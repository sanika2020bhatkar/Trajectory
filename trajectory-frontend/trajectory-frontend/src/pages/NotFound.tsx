import { Link } from 'react-router'
import Logo from '../components/Logo'

// Any address the app doesn't know, logged in or not.
function NotFound() {
    return (
        <div className="flex min-h-screen flex-col bg-page p-[clamp(1.75rem,5vw,4rem)] text-ink">
            <div className="self-start">
                <Logo to="/" />
            </div>
            <main className="flex grow flex-col items-center justify-center gap-4 py-12 text-center">
                <p className="font-display text-[clamp(4.5rem,14vw,7.5rem)] leading-none font-medium tracking-display text-accent">404</p>
                <h1 className="font-display text-[1.75rem] font-medium tracking-display sm:text-[2rem]">This page went off course</h1>
                <p className="max-w-md text-[0.9375rem] text-muted">The address you followed doesn't exist in Trajectory.</p>
                <Link
                    to="/"
                    className="mt-2 inline-flex h-12 items-center rounded-[0.625rem] bg-button px-[1.375rem] text-[0.9375rem] font-semibold text-on-button"
                >
                    Back to the start
                </Link>
            </main>
        </div>
    )
}

export default NotFound
