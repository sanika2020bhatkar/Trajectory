import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, Navigate, useNavigate } from 'react-router'
import { register as registerUser } from '../api/auth'
import { toErrorResponse } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import AuthLayout from '../components/AuthLayout'
import Field, { inputClass } from '../components/Field'
import PasswordInput from '../components/PasswordInput'

type RegisterForm = {
    fullName: string
    email: string
    password: string
    confirmPassword: string
}

// The backend names this check "passwordsMatch"; show it under the confirm box.
const serverFieldToFormField: Record<string, keyof RegisterForm> = {
    fullName: 'fullName',
    email: 'email',
    password: 'password',
    confirmPassword: 'confirmPassword',
    passwordsMatch: 'confirmPassword',
}

function Register() {
    const { user } = useAuth()
    const navigate = useNavigate()
    const [formError, setFormError] = useState<string | null>(null)

    const {
        register,
        handleSubmit,
        setError,
        getValues,
        getFieldState,
        trigger,
        control,
        formState: { errors, isSubmitting },
    } = useForm<RegisterForm>({ mode: 'onTouched' })

    // Live check while typing: show a tick once both boxes are filled in and equal.
    const password = useWatch({ control, name: 'password' })
    const confirmPassword = useWatch({ control, name: 'confirmPassword' })
    const passwordsMatch = Boolean(password) && password === confirmPassword

    if (user) {
        return <Navigate to="/dashboard" replace />
    }

    const onSubmit = async (data: RegisterForm) => {
        setFormError(null)
        try {
            await registerUser(data)
            navigate('/login', { state: { registered: true, email: data.email.trim().toLowerCase() } })
        } catch (error) {
            const apiError = toErrorResponse(error)
            if (apiError.code === 'EMAIL_ALREADY_EXISTS') {
                setError('email', { message: apiError.message })
            } else if (apiError.code === 'VALIDATION_FAILED') {
                for (const fieldError of apiError.fieldErrors) {
                    const field = serverFieldToFormField[fieldError.field]
                    if (field) {
                        setError(field, { message: fieldError.message })
                    }
                }
            } else {
                setFormError(apiError.message)
            }
        }
    }

    return (
        <AuthLayout>
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                    <h2 className="font-display text-[2rem] font-medium tracking-display sm:text-4xl">Create your account</h2>
                    <p className="text-muted">Start tracking every application in one place.</p>
                </div>

                {formError && (
                    <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 font-medium text-accent-text">
                        {formError}
                    </p>
                )}

                <Field label="Full name" error={errors.fullName?.message}>
                    <input
                        autoComplete="name"
                        className={inputClass}
                        aria-invalid={errors.fullName ? true : undefined}
                        {...register('fullName', {
                            required: 'Full name is required.',
                            maxLength: { value: 100, message: 'Full name must be at most 100 characters.' },
                        })}
                    />
                </Field>

                <Field label="Email" error={errors.email?.message}>
                    <input
                        type="email"
                        autoComplete="email"
                        className={inputClass}
                        aria-invalid={errors.email ? true : undefined}
                        {...register('email', {
                            required: 'Email is required.',
                            pattern: { value: /^\S+@\S+\.\S+$/, message: 'Must be a valid email address.' },
                        })}
                    />
                </Field>

                <Field label="Password" error={errors.password?.message}>
                    <PasswordInput
                        autoComplete="new-password"
                        aria-invalid={errors.password ? true : undefined}
                        {...register('password', {
                            // Re-check the confirm box only once it has been visited,
                            // so it doesn't complain while it's still empty.
                            onChange: () => {
                                if (getFieldState('confirmPassword').isTouched) void trigger('confirmPassword')
                            },
                            required: 'Password is required.',
                            minLength: { value: 8, message: 'Password must be 8 to 72 characters.' },
                            maxLength: { value: 72, message: 'Password must be 8 to 72 characters.' },
                            pattern: {
                                value: /^(?=.*[A-Za-z])(?=.*\d).*$/,
                                message: 'Password must contain at least one letter and one number.',
                            },
                        })}
                    />
                </Field>

                <Field label="Confirm password" error={errors.confirmPassword?.message}>
                    <PasswordInput
                        autoComplete="new-password"
                        aria-invalid={errors.confirmPassword ? true : undefined}
                        {...register('confirmPassword', {
                            required: 'Please confirm your password.',
                            validate: (value) => value === getValues('password') || 'Passwords do not match.',
                        })}
                    />
                    {passwordsMatch && !errors.confirmPassword && (
                        <span role="status" className="text-sm font-medium text-ink">
                            ✓ Passwords match
                        </span>
                    )}
                </Field>

                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="h-13 rounded-full bg-button font-semibold text-on-button disabled:opacity-60"
                >
                    {isSubmitting ? 'Creating account…' : 'Create account'}
                </button>

                <p className="text-center text-muted">
                    Already have an account?{' '}
                    <Link to="/login" className="font-semibold text-accent-text">
                        Log in
                    </Link>
                </p>
            </form>
        </AuthLayout>
    )
}

export default Register