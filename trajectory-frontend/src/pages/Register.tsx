import { Link } from 'react-router'
import Logo from '../components/Logo'

function Register() {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-page px-6 text-ink">
            <Logo to="/" />
            <div className="flex w-full max-w-md flex-col gap-4 rounded-card bg-surface p-8">
                <h1 className="font-display text-3xl font-bold">Create your account</h1>
                <p className="text-muted">The real registration form arrives in step F3.</p>
                <p className="text-center text-muted">
                    Already have an account?{' '}
                    <Link to="/login" className="font-semibold text-accent-text">
                        Log in
                    </Link>
                </p>
            </div>
        </div>
    )
}

export default Register