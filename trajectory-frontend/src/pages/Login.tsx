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
        <AuthLayout story="Pick up your search right where you left it.">
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex w-full max-w-[25rem] flex-col gap-[1.125rem]">
                <div className="flex flex-col gap-1.5">
                    <h1 className="font-display text-[2rem] font-medium tracking-display sm:text-[2.25rem]">Welcome back</h1>
                    <p className="text-[0.9375rem] text-muted">Log in to see your applications.</p>
                </div>

                {state.registered && !formError && (
                    <p role="status" className="rounded-[0.625rem] bg-accent-soft px-4 py-3 text-sm font-medium text-accent-text">
                        Account created. Log in to get started.
                    </p>
                )}
                {formError && (
                    <p role="alert" className="rounded-[0.625rem] bg-accent-soft px-4 py-3 text-sm font-medium text-accent-text">
                        {formError}
                    </p>
                )}

                <Field label="Email" error={errors.email?.message}>
                    <input
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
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
                    className="h-12 rounded-[0.625rem] bg-button text-[0.9375rem] font-semibold text-on-button disabled:opacity-60"
                >
                    {isSubmitting ? 'Logging in…' : 'Log in'}
                </button>

                <p className="text-center text-sm text-muted">
                    New here?{' '}
                    <Link to="/register" className="font-semibold text-accent-text hover:underline">
                        Create a free account
                    </Link>
                </p>
            </form>
        </AuthLayout>
    )
}

export default Login