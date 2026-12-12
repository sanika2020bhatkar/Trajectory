import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { toErrorResponse } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import AuthLayout from '../components/AuthLayout'
import Field, { inputClass } from '../components/Field'
import PasswordInput from '../components/PasswordInput'

type LoginForm = {
    email: string
    password: string
}

type LocationState = {
    from?: string
    registered?: boolean
    email?: string
}

function Login() {
    const { user, login } = useAuth()
    const navigate = useNavigate()
    const location = useLocation()
    const state = (location.state ?? {}) as LocationState
    const [formError, setFormError] = useState<string | null>(null)

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<LoginForm>({ defaultValues: { email: state.email ?? '', password: '' } })

    if (user) {
        return <Navigate to="/dashboard" replace />
    }

    const onSubmit = async (data: LoginForm) => {
        setFormError(null)
        try {
            await login(data.email, data.password)
            navigate(state.from ?? '/dashboard', { replace: true })
        } catch (error) {
            setFormError(toErrorResponse(error).message)
        }
    }

    return (
        <AuthLayout>
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                    <h2 className="font-display text-[2rem] font-medium tracking-display sm:text-4xl">Welcome back</h2>
                    <p className="text-muted">Log in to pick up where you left off.</p>
                </div>

                {state.registered && !formError && (
                    <p role="status" className="rounded-2xl bg-accent-soft px-4 py-3 font-medium text-accent-text">
                        Account created. Log in to get started.
                    </p>
                )}
                {formError && (
                    <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 font-medium text-accent-text">
                        {formError}
                    </p>
                )}

                <Field label="Email" error={errors.email?.message}>
                    <input
                        type="email"
                        autoComplete="email"
                        className={inputClass}
                        aria-invalid={errors.email ? true : undefined}
                        {...register('email', { required: 'Email is required.' })}
                    />
                </Field>

                <Field label="Password" error={errors.password?.message}>
                    <PasswordInput
                        autoComplete="current-password"
                        aria-invalid={errors.password ? true : undefined}
                        {...register('password', { required: 'Password is required.' })}
                    />
                </Field>

                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="h-13 rounded-full bg-button font-semibold text-on-button disabled:opacity-60"
                >
                    {isSubmitting ? 'Logging in…' : 'Log in'}
                </button>

                <p className="text-center text-muted">
                    New here?{' '}
                    <Link to="/register" className="font-semibold text-accent-text">
                        Create an account
                    </Link>
                </p>
            </form>
        </AuthLayout>
    )
}

export default Login