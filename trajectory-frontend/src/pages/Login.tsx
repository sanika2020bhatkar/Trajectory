import { Link } from 'react-router'
import Logo from '../components/Logo'

function Login() {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-page px-6 text-ink">
            <Logo to="/" />
            <div className="flex w-full max-w-md flex-col gap-4 rounded-card bg-surface p-8">
                <h1 className="font-display text-3xl font-bold">Welcome back</h1>
                <p className="text-muted">The real login form arrives in step F3.</p>
                <Link
                    to="/dashboard"
                    className="inline-flex h-12 items-center justify-center rounded-full bg-button px-6 font-semibold text-on-button"
                >
                    Continue to the dashboard
                </Link>
                <p className="text-center text-muted">
                    New here?{' '}
                    <Link to="/register" className="font-semibold text-accent-text">
                        Create an account
                    </Link>
                </p>
            </div>
        </div>
    )
}

export default Login