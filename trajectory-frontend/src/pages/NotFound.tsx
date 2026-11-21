import { Link } from 'react-router'

function NotFound() {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-page px-6 text-center text-ink">
            <p className="font-display text-8xl font-extrabold text-accent">404</p>
            <h1 className="font-display text-3xl font-bold">This page went off course</h1>
            <p className="max-w-md text-muted">The address you followed doesn't exist in Trajectory.</p>
            <Link
                to="/"
                className="inline-flex h-12 items-center rounded-full bg-button px-6 font-semibold text-on-button"
            >
                Back to the start
            </Link>
        </div>
    )
}

export default NotFound