import { Link } from 'react-router'
import Logo from '../components/Logo'

function Landing() {
    return (
        <div className="min-h-screen bg-page text-ink">
            <div className="mx-auto flex min-h-screen max-w-6xl flex-col gap-16 px-6 py-8">
                <header className="flex items-center justify-between gap-4">
                    <Logo to="/" />
                    <Link to="/login" className="font-medium text-muted hover:text-ink">
                        Log in
                    </Link>
                </header>

                <section className="flex grow flex-col justify-center gap-6">
                    <h1 className="max-w-4xl font-display text-5xl font-extrabold leading-none tracking-tight sm:text-7xl">
                        Every application is a step on your <span className="text-accent">trajectory</span>.
                    </h1>
                    <p className="max-w-2xl text-lg text-muted">
                        Log the jobs you apply for, move them along as you hear back, and see your whole search at a glance.
                    </p>
                    <div className="flex flex-wrap gap-3">
                        <Link
                            to="/register"
                            className="inline-flex h-13 items-center rounded-full bg-button px-6 font-semibold text-on-button"
                        >
                            Create an account
                        </Link>
                        <Link
                            to="/login"
                            className="inline-flex h-13 items-center rounded-full border border-line-strong px-6 font-medium"
                        >
                            Log in
                        </Link>
                    </div>
                </section>
            </div>
        </div>
    )
}

export default Landing