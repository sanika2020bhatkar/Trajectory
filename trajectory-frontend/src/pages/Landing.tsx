import { useRef } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import Logo from '../components/Logo'
import { useLandingMotion } from '../motion/useLandingMotion'

const GITHUB_URL = 'https://github.com/sanika2020bhatkar/Trajectory'

const STEPS = [
    {
        number: '01',
        title: 'Save it',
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

const primaryButton =
    'inline-flex h-13 items-center rounded-xl bg-button px-6 text-[0.9375rem] font-semibold text-on-button transition-transform hover:-translate-y-0.5'
const secondaryButton =
    'inline-flex h-13 items-center rounded-xl border border-line-strong bg-surface px-[1.375rem] text-[0.9375rem] font-semibold transition-transform hover:-translate-y-0.5'
const card = 'rounded-card border border-line bg-surface transition duration-300 hover:-translate-y-1 hover:shadow-lg'
const eyebrow = 'text-[0.8125rem] font-semibold tracking-[0.08em] text-accent-text uppercase'
const sectionTitle = 'font-display text-4xl leading-[1.1] font-medium tracking-display sm:text-[2.625rem]'

function Landing() {
    const { user } = useAuth()
    const rootRef = useRef<HTMLDivElement>(null)
    useLandingMotion(rootRef)

    return (
        <div ref={rootRef} className="min-h-screen overflow-x-hidden bg-page text-ink">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
                {/* Top bar */}
                <header className="flex flex-wrap items-center gap-x-6 gap-y-3 py-5">
                    <Logo to="/" />
                    <nav aria-label="Sections" className="hidden gap-6 text-sm text-muted md:flex">
                        <a href="#how" className="hover:text-ink">How it works</a>
                        <a href="#features" className="hover:text-ink">Features</a>
                    </nav>
                    <div className="ml-auto flex items-center gap-2">
                        {user ? (
                            <Link to="/dashboard" className="font-semibold text-accent-text">
                                Go to your dashboard →
                            </Link>
                        ) : (
                            <>
                                <Link to="/login" className="inline-flex h-11 items-center px-3.5 text-sm font-medium">
                                    Log in
                                </Link>
                                <Link
                                    to="/register"
                                    className="inline-flex h-11 items-center rounded-[0.625rem] bg-button px-[1.125rem] text-sm font-semibold text-on-button"
                                >
                                    Create free account
                                </Link>
                            </>
                        )}
                    </div>
                </header>

                {/* Hero */}
                <section className="flex flex-wrap items-center gap-12 pt-12 pb-24 sm:pt-16">
                    <div className="flex min-w-0 flex-[1_1_26rem] flex-col gap-6">
                        <span
                            data-hero
                            className="inline-flex items-center gap-2 self-start rounded-full bg-accent-soft px-3 py-1.5 text-[0.8125rem] font-semibold text-accent-text"
                        >
                            <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
                            A free job application tracker
                        </span>
                        <h1
                            data-hero
                            className="font-display text-[clamp(2.75rem,6vw,4.75rem)] leading-[1.02] font-medium tracking-[-0.03em]"
                        >
                            Every application is a step on your{' '}
                            <em className="text-accent">trajectory.</em>
                        </h1>
                        <p data-hero className="max-w-lg text-lg leading-relaxed text-muted">
                            Log the jobs you apply for, move them along as you hear back, keep every resume version you
                            sent, and see your whole search at a glance.
                        </p>
                        <div data-hero className="flex flex-wrap gap-3">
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
                        <span data-hero className="text-[0.8125rem] text-muted">
                            Free to use. Only you can see your applications.
                        </span>
                    </div>

                    <div className="min-w-0 flex-[1_1_26rem]">
                        <AppPreview />
                    </div>
                </section>

                {/* How it works */}
                <section id="how" className="flex scroll-mt-6 flex-col gap-7 pb-24">
                    <SectionHeading label="How it works" title="Three steps, from first find to final offer." />
                    <ol className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        {STEPS.map((step) => (
                            <li key={step.number} data-reveal className={`${card} flex flex-col gap-3 p-7`}>
                                <span className="font-display text-[2.125rem] text-accent">{step.number}</span>
                                <h3 className="text-[1.1875rem] font-semibold">{step.title}</h3>
                                <p className="text-[0.9375rem] leading-relaxed text-muted">{step.text}</p>
                            </li>
                        ))}
                    </ol>
                </section>

                {/* Features */}
                <section id="features" className="flex scroll-mt-6 flex-col gap-7 pb-24">
                    <SectionHeading label="Features" title="Everything about your search, in one calm place." />
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        <Feature
                            title="A pipeline with rules"
                            text="Statuses only move in ways that make sense, and every change lands in a history timeline."
                        >
                            <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                                <span className="rounded-full bg-surface-2 px-2.5 py-1 text-muted">Saved</span>
                                <span aria-hidden="true" className="text-muted">→</span>
                                <span className="rounded-full bg-blue-soft px-2.5 py-1 text-blue-ink">Applied</span>
                                <span aria-hidden="true" className="text-muted">→</span>
                                <span className="rounded-full bg-violet-soft px-2.5 py-1 text-violet-ink">Interview</span>
                                <span aria-hidden="true" className="text-muted">→</span>
                                <span className="rounded-full bg-green-soft px-2.5 py-1 text-green-ink">Offer</span>
                            </div>
                        </Feature>
                        <Feature
                            title="Every resume version, remembered"
                            text="Upload your resumes once. Each application remembers exactly which version you sent, with a preview beside it."
                        >
                            <div className="flex gap-2 text-xs font-bold">
                                <span className="rounded-lg border border-line bg-surface-2 px-2.5 py-1.5">v1</span>
                                <span className="rounded-lg border border-line bg-surface-2 px-2.5 py-1.5">v2</span>
                                <span className="rounded-lg bg-accent-soft px-2.5 py-1.5 text-accent-text">v3 · latest</span>
                            </div>
                        </Feature>
                        <Feature
                            title="Your search at a glance"
                            text="A dashboard with what's active, how far applications get, and what changed recently."
                        >
                            <div aria-hidden="true" className="font-display flex gap-5 text-[2.375rem]">
                                <span>24</span>
                                <span>16</span>
                                <span className="text-accent">1</span>
                            </div>
                        </Feature>
                    </div>
                </section>

                {/* Final call to action */}
                <section data-reveal className="flex flex-col items-center gap-5 pb-24 text-center">
                    <h2 className="font-display max-w-3xl text-[clamp(2.25rem,5vw,3.375rem)] leading-[1.08] font-medium tracking-display">
                        Your next application is a step forward.
                    </h2>
                    {user ? (
                        <Link to="/dashboard" className={primaryButton}>
                            Open your dashboard
                        </Link>
                    ) : (
                        <>
                            <p className="text-[1.0625rem] text-muted">Start tracking it in under a minute.</p>
                            <Link to="/register" className={primaryButton}>
                                Create a free account
                            </Link>
                        </>
                    )}
                </section>

                <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-[1.375rem] pb-8 text-[0.8125rem] text-muted">
                    <span>Trajectory · Built with Spring Boot and React</span>
                    <a href={GITHUB_URL} target="_blank" rel="noreferrer" className="font-medium hover:text-ink">
                        View the code on GitHub ↗
                    </a>
                </footer>
            </div>
        </div>
    )
}

function SectionHeading({ label, title }: { label: string; title: string }) {
    return (
        <div data-reveal className="flex max-w-xl flex-col gap-2.5">
            <span className={eyebrow}>{label}</span>
            <h2 className={sectionTitle}>{title}</h2>
        </div>
    )
}

function Feature({ title, text, children }: { title: string; text: string; children: ReactNode }) {
    return (
        <article data-reveal className={`${card} flex flex-col gap-3.5 p-7`}>
            {children}
            <h3 className="text-[1.1875rem] font-semibold">{title}</h3>
            <p className="text-[0.9375rem] leading-relaxed text-muted">{text}</p>
        </article>
    )
}

// A small picture of the app: a pipeline with a card that moves from Applied to Interview
// (the motion lives in useLandingMotion), and the dotted route from Saved to Hired.
function AppPreview() {
    return (
        <div
            data-preview
            role="img"
            aria-label="Preview of Trajectory: a job card moving from Applied to Interview"
            className="overflow-hidden rounded-[1.1rem] border border-line bg-surface shadow-2xl shadow-black/10"
        >
            <div aria-hidden="true">
                <div className="flex items-center gap-1.5 border-b border-line bg-surface-2 px-3.5 py-3">
                    <span className="size-2.5 rounded-full bg-line-strong" />
                    <span className="size-2.5 rounded-full bg-line-strong" />
                    <span className="size-2.5 rounded-full bg-line-strong" />
                    <span className="ml-2.5 text-xs text-muted">Your pipeline</span>
                </div>

                <div className="grid grid-cols-2 gap-3.5 p-4 sm:p-5">
                    <div className="flex min-h-56 flex-col gap-2 rounded-xl bg-blue-soft p-2.5">
                        <span className="px-1 py-0.5 text-xs font-semibold text-blue-ink">Applied · 9</span>
                        <div
                            data-travel
                            className="relative z-10 overflow-hidden rounded-lg border border-line bg-surface p-3 shadow-md"
                        >
                            <span data-travel-glow className="absolute inset-0 bg-violet-soft opacity-0" />
                            <div className="relative flex flex-col gap-0.5">
                                <span className="text-sm font-semibold">Full Stack Developer</span>
                                <span className="text-xs text-muted">Orbit Systems</span>
                                <span className="text-[0.6875rem] text-muted">Tech Resume · v3</span>
                            </div>
                        </div>
                        <MiniCard title="Software Engineer I" company="Northwind" />
                    </div>
                    <div className="flex min-h-56 flex-col gap-2 rounded-xl bg-violet-soft p-2.5">
                        <span className="px-1 py-0.5 text-xs font-semibold text-violet-ink">Interview · 4</span>
                        {/* The empty space the moving card lands in (its height is set to match the card) */}
                        <div data-travel-slot className="h-[4.6rem] shrink-0" />
                        <MiniCard title="React Developer" company="Harbor Tech" />
                    </div>
                </div>

                <div className="px-4 pb-5 sm:px-5">
                    <svg viewBox="0 0 440 70" className="h-auto w-full">
                        <defs>
                            <clipPath id="route-reveal">
                                <rect data-route-reveal x="0" y="0" width="440" height="70" />
                            </clipPath>
                        </defs>
                        <g clipPath="url(#route-reveal)">
                            <path
                                d="M14 52 C 90 52, 110 20, 180 28 S 300 50, 330 22 S 400 12, 426 14"
                                fill="none"
                                className="stroke-accent"
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeDasharray="4 8"
                            />
                            <circle cx="14" cy="52" r="6" className="fill-ink" />
                            <circle cx="180" cy="28" r="6" className="fill-blue" />
                            <circle cx="330" cy="22" r="6" className="fill-violet" />
                            <circle cx="426" cy="14" r="8" className="fill-accent" />
                        </g>
                    </svg>
                    <div className="flex justify-between text-[0.6875rem] text-muted">
                        <span>Saved</span>
                        <span>Applied</span>
                        <span>Interview</span>
                        <span>Hired</span>
                    </div>
                </div>
            </div>
        </div>
    )
}

function MiniCard({ title, company }: { title: string; company: string }) {
    return (
        <div className="flex flex-col gap-0.5 rounded-lg border border-line bg-surface p-3">
            <span className="text-sm font-semibold">{title}</span>
            <span className="text-xs text-muted">{company}</span>
        </div>
    )
}

export default Landing
