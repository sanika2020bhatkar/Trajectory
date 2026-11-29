import { Link } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import Logo from '../components/Logo'

// A sample route for the hero card. Real numbers live on the dashboard.
const SAMPLE_ROUTE = [
    { label: 'Saved', count: 2 },
    { label: 'Applied', count: 8 },
    { label: 'Interview', count: 3, here: true },
    { label: 'Offer', count: 1 },
    { label: 'Hired', count: 0 },
]

const STEPS = [
    {
        number: '01',
        title: 'Log it',
        text: 'Save a job the moment you find it: company, role, link and where you saw it.',
    },
    {
        number: '02',
        title: 'Move it along',
        text: 'Applied, interview, offer. Every change is checked against the rules and kept in a timeline.',
    },
    {
        number: '03',
        title: 'See the whole search',
        text: 'Your dashboard shows what is active, what is moving and what needs a follow-up.',
    },
]

const primaryButton = 'inline-flex h-13 items-center rounded-full bg-button px-6 font-semibold text-on-button'
const secondaryButton = 'inline-flex h-13 items-center rounded-full border border-line-strong px-6 font-medium'

function Landing() {
    const { user } = useAuth()

    return (
        <div className="min-h-screen bg-page text-ink">
            <div className="mx-auto flex max-w-6xl flex-col gap-20 px-6 py-8 sm:gap-28">
                <header className="flex flex-wrap items-center justify-between gap-4">
                    <Logo to="/" />
                    {user ? (
                        <Link to="/dashboard" className="font-semibold text-accent-text">
                            Go to your dashboard →
                        </Link>
                    ) : (
                        <Link to="/login" className="font-medium text-muted hover:text-ink">
                            Log in
                        </Link>
                    )}
                </header>

                {/* Hero */}
                <section className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
                    <div className="flex flex-col gap-6">
                        <h1 className="font-display text-5xl leading-[0.95] font-extrabold tracking-tight sm:text-7xl">
                            Every application is a step on your <span className="text-accent">trajectory</span>.
                        </h1>
                        <p className="max-w-xl text-lg text-muted">
                            Log the jobs you apply for, move them along as you hear back, and see your whole search at a
                            glance.
                        </p>
                        <div className="flex flex-wrap gap-3">
                            {user ? (
                                <Link to="/dashboard" className={primaryButton}>
                                    Open your dashboard
                                </Link>
                            ) : (
                                <>
                                    <Link to="/register" className={primaryButton}>
                                        Create a free account
                                    </Link>
                                    <Link to="/login" className={secondaryButton}>
                                        Log in
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>

                    <RouteCard />
                </section>

                {/* How it works */}
                <section className="flex flex-col gap-8">
                    <h2 className="font-display text-3xl font-bold sm:text-4xl">How it works</h2>
                    <ol className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        {STEPS.map((step) => (
                            <li key={step.number} className="flex flex-col gap-3 rounded-card bg-surface p-7">
                                <span className="font-display text-sm font-bold tracking-widest text-accent-text">
                                    {step.number}
                                </span>
                                <h3 className="font-display text-2xl font-bold">{step.title}</h3>
                                <p className="text-muted">{step.text}</p>
                            </li>
                        ))}
                    </ol>
                </section>

                <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 pb-4 text-sm text-muted">
                    <span>Trajectory · Built with Spring Boot and React</span>
                    <a
                        href="https://github.com/sanika2020bhatkar/Trajectory"
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium hover:text-ink"
                    >
                        View the code on GitHub ↗
                    </a>
                </footer>
            </div>
        </div>
    )
}

// The black "route" card: the pipeline as a line with stops, like the dashboard.
function RouteCard() {
    return (
        <div className="flex flex-col gap-8 rounded-card bg-block p-6 text-on-block sm:p-8">
            <div className="flex items-baseline justify-between gap-3">
                <span className="font-display text-xl font-bold">Your route</span>
                <span className="text-sm text-on-block-muted">Example</span>
            </div>
            <ol className="relative grid grid-cols-5 gap-1" aria-label="Example route from Saved to Hired">
                <span aria-hidden="true" className="absolute top-[3.9rem] right-[10%] left-[10%] h-[3px] rounded-full bg-on-block-muted/40" />
                {SAMPLE_ROUTE.map((stop) => (
                    <li key={stop.label} className="relative flex flex-col items-center gap-3 text-center">
                        <span className={`font-display h-9 text-3xl leading-none font-extrabold ${stop.here ? 'text-accent' : ''}`}>
                            {stop.count}
                        </span>
                        <span
                            aria-hidden="true"
                            className={`size-6 rounded-full ${
                                stop.here
                                    ? 'bg-accent ring-[6px] ring-accent/25'
                                    : 'border-[3px] border-on-block-muted/60 bg-block'
                            }`}
                        />
                        <span className="text-xs font-medium sm:text-sm">{stop.label}</span>
                    </li>
                ))}
            </ol>
            <p className="rounded-2xl bg-on-block/10 px-4 py-3 text-sm">
                <strong className="text-accent">3 interviews</strong> this month. Every application travels this line,
                left to right.
            </p>
        </div>
    )
}

export default Landing