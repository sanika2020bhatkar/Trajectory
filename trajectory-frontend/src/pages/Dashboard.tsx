import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import gsap from 'gsap'
import { listApplications } from '../api/applications'
import { useAuth } from '../auth/AuthContext'
import EmptyState from '../components/EmptyState'
import FollowUpsDue from '../components/FollowUpsDue'
import { useLiveSummary } from '../hooks/useLiveSummary'
import { prefersReducedMotion } from '../motion/usePageEnter'
import type { ApplicationStatus, ApplicationSummary } from '../types/api'
import { formatRelative, plural, STATUS_LABELS, WORK_MODE_LABELS } from '../utils/labels'
import { STATUS_STYLE } from '../utils/statusStyle'

// The four columns of "Your pipeline", as in the design.
const PIPELINE: ApplicationStatus[] = ['SAVED', 'APPLIED', 'INTERVIEW', 'OFFER_RECEIVED']
const CARDS_PER_COLUMN = 2
const WEEKS = 8
const DAY = 24 * 60 * 60 * 1000

const card = 'rounded-panel border border-line bg-surface'
const lift = 'transition duration-200 hover:-translate-y-[0.1875rem] hover:shadow-[0_0.625rem_1.75rem_rgb(31_29_26/0.08)]'

function greeting(): string {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
}

// "Saturday, 12 December"
function todayLong(): string {
    const now = new Date()
    const weekday = now.toLocaleDateString('en-GB', { weekday: 'long' })
    return `${weekday}, ${now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`
}

// Monday 00:00 of the week a date falls in.
function startOfWeek(date: Date): Date {
    const start = new Date(date.getFullYear(), date.getMonth(), date.getDate())
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
    return start
}

// "Bluepeak · Pune" or "Acme Corp · Remote"
function companyLine(application: ApplicationSummary): string {
    return [application.companyName, application.location ?? (application.workMode && WORK_MODE_LABELS[application.workMode])]
        .filter(Boolean)
        .join(' · ')
}

function Dashboard() {
    const { user } = useAuth()
    const firstName = user?.fullName.split(' ')[0] ?? ''
    const { summary, error, countOf, reload } = useLiveSummary()
    const [pipeline, setPipeline] = useState<Partial<Record<ApplicationStatus, ApplicationSummary[]>>>({})
    const [weeks, setWeeks] = useState<number[] | null>(null)

    // The newest cards in each pipeline column (one small request per column).
    useEffect(() => {
        let ignore = false
        Promise.all(
            PIPELINE.map((status) =>
                listApplications({ statuses: [status], size: CARDS_PER_COLUMN }).then((page) => [status, page.content] as const),
            ),
        )
            .then((columns) => {
                if (!ignore) setPipeline(Object.fromEntries(columns))
            })
            .catch(() => {
                // The columns stay empty; the counts above still show.
            })
        return () => {
            ignore = true
        }
    }, [])

    // Applications per week for the last 8 weeks, counted from each application's applied date.
    // Reads the list newest first and stops once it reaches dates older than 8 weeks.
    useEffect(() => {
        let ignore = false
        const thisWeek = startOfWeek(new Date())
        const oldest = new Date(thisWeek.getTime() - (WEEKS - 1) * 7 * DAY)
        const counts = new Array<number>(WEEKS).fill(0)

        async function load() {
            for (let page = 0; page < 10; page++) {
                const result = await listApplications({ sort: 'applicationDate,desc', page, size: 50 })
                let reachedOlder = false
                for (const application of result.content) {
                    if (!application.applicationDate) continue // Saved jobs have no applied date
                    const [y, m, d] = application.applicationDate.split('-').map(Number)
                    const date = new Date(y, m - 1, d)
                    if (date < oldest) {
                        reachedOlder = true
                        break
                    }
                    const weeksAgo = Math.round((thisWeek.getTime() - startOfWeek(date).getTime()) / (7 * DAY))
                    if (weeksAgo >= 0 && weeksAgo < WEEKS) counts[WEEKS - 1 - weeksAgo]++
                }
                if (reachedOlder || result.last) break
            }
            if (!ignore) setWeeks(counts)
        }
        load().catch(() => {
            if (!ignore) setWeeks(null)
        })
        return () => {
            ignore = true
        }
    }, [])

    if (error && !summary) {
        return <EmptyState title="Couldn't load your dashboard">{error}</EmptyState>
    }
    if (!summary) {
        return <p className="py-16 text-center text-muted">Loading your dashboard…</p>
    }

    const { counts, recentApplications } = summary

    const header = (
        <header className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
                <span className="text-[0.8125rem] text-muted">{todayLong()}</span>
                <h1 className="font-display text-[2rem] leading-tight font-medium tracking-display sm:text-[2.5rem]">
                    {greeting()}, {firstName}
                </h1>
                {counts.total > 0 && <SummaryLine interviews={countOf('INTERVIEW')} saved={countOf('SAVED')} />}
            </div>
            <NewApplicationButton />
        </header>
    )

    // Brand-new user: one friendly prompt instead of a wall of zeros (FR-DSH-05).
    if (counts.total === 0) {
        return (
            <div className="flex flex-col gap-7">
                {header}
                <EmptyState title="Your route starts here" action={<NewApplicationButton />}>
                    Add your first application and watch it travel from Saved to Hired.
                </EmptyState>
            </div>
        )
    }

    const appliedThisWeek = weeks ? weeks[WEEKS - 1] : null
    const latestOffer = pipeline.OFFER_RECEIVED?.[0]

    return (
        <div className="flex flex-col gap-7">
            {header}

            {/* Reminders: only shown when something is due (FR-DSH-07) */}
            <FollowUpsDue items={summary.followUpsDue} total={counts.followUpsDue} onChanged={reload} />

            {/* The four numbers */}
            <section aria-label="Totals" className="grid grid-cols-2 gap-3.5 md:grid-cols-4">
                <Stat label="Total applications" value={counts.total}>
                    {appliedThisWeek ? <span className="text-green-ink">+{appliedThisWeek} this week</span> : 'Since you started'}
                </Stat>
                <Stat label="Active" value={counts.active}>
                    Still in play, not closed yet
                </Stat>
                <Stat label="Interviews" value={counts.interviews}>
                    At the interview stage
                </Stat>
                <Stat label="Offers" value={counts.offers} highlight>
                    {latestOffer ? latestOffer.companyName : counts.offers > 0 ? 'Offers and hires' : 'None yet, keep going'}
                </Stat>
            </section>

            {/* Your pipeline: the newest cards in four columns */}
            <section className="flex flex-col gap-3.5">
                <div className="flex items-baseline justify-between">
                    <h2 className="text-[1.0625rem] font-semibold">Your pipeline</h2>
                    <Link to="/applications" className="text-[0.8125rem] text-accent-text hover:underline">
                        View all
                    </Link>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {PIPELINE.map((status) => (
                        <PipelineColumn key={status} status={status} count={countOf(status)} cards={pipeline[status]} />
                    ))}
                </div>
            </section>

            <section className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
                <WeeklyChart weeks={weeks} />
                <div className={`${card} flex flex-col gap-3.5 p-5`}>
                    <h2 className="text-[0.9375rem] font-semibold">Recent activity</h2>
                    <ul className="flex flex-col gap-3.5">
                        {recentApplications.slice(0, 3).map((application) => (
                            <li key={application.id} className="flex items-start gap-3">
                                <span
                                    aria-hidden="true"
                                    className={`mt-[0.3125rem] size-2 shrink-0 rounded-full ${STATUS_STYLE[application.status].dot}`}
                                />
                                <div className="flex min-w-0 flex-col gap-0.5">
                                    <Link to={`/applications/${application.id}`} className="text-sm hover:underline">
                                        {application.status === 'SAVED' ? (
                                            <>
                                                Saved <strong>{application.jobTitle}</strong> at {application.companyName}
                                            </>
                                        ) : (
                                            <>
                                                {application.companyName} is now <strong>{STATUS_LABELS[application.status]}</strong>
                                            </>
                                        )}
                                    </Link>
                                    <span className="text-[0.75rem] text-muted">{formatRelative(application.updatedAt)}</span>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>
        </div>
    )
}

function NewApplicationButton() {
    return (
        <Link
            to="/applications/new"
            className="inline-flex h-11 items-center gap-2 rounded-[0.625rem] bg-button px-[1.125rem] text-sm font-semibold text-on-button"
        >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" className="size-4">
                <path d="M12 5v14M5 12h14" />
            </svg>
            New application
        </Link>
    )
}

// "You have 2 interviews in progress and 4 saved jobs waiting for an application."
function SummaryLine({ interviews, saved }: { interviews: number; saved: number }) {
    const parts = []
    if (interviews > 0) {
        parts.push(
            <span key="i">
                <strong className="font-semibold text-ink">{plural(interviews, 'interview')}</strong> in progress
            </span>,
        )
    }
    if (saved > 0) {
        parts.push(
            <span key="s">
                <strong className="font-semibold text-ink">{plural(saved, 'saved job')}</strong> waiting for an application
            </span>,
        )
    }
    return (
        <p className="text-[0.9375rem] text-muted">
            {parts.length === 0 ? (
                'Every application is a step forward.'
            ) : (
                <>
                    You have {parts[0]}
                    {parts[1] && <> and {parts[1]}</>}.
                </>
            )}
        </p>
    )
}

function Stat({ label, value, highlight = false, children }: { label: string; value: number; highlight?: boolean; children: ReactNode }) {
    return (
        <div
            className={`flex flex-col gap-2 rounded-panel border p-[1.125rem] ${lift} ${
                highlight ? 'border-accent-line bg-accent-soft text-accent-text' : 'border-line bg-surface'
            }`}
        >
            <span className={`text-[0.8125rem] ${highlight ? '' : 'text-muted'}`}>{label}</span>
            <span className="text-[2.125rem] leading-none font-bold tracking-[-0.03em]">{value}</span>
            <span className={`text-[0.75rem] ${highlight ? '' : 'text-muted'}`}>{children}</span>
        </div>
    )
}

function PipelineColumn({ status, count, cards }: { status: ApplicationStatus; count: number; cards?: ApplicationSummary[] }) {
    const style = STATUS_STYLE[status]
    return (
        <div className={`flex flex-col gap-2 rounded-panel p-3 ${style.soft}`}>
            <Link
                to={`/applications?status=${status}`}
                className={`flex items-center gap-2 px-1 py-0.5 text-[0.8125rem] font-semibold hover:underline ${status === 'SAVED' ? 'text-ink' : style.ink}`}
            >
                <span aria-hidden="true" className={`size-2 rounded-full ${style.dot}`} />
                {STATUS_LABELS[status]}
                <span className={`font-medium ${status === 'SAVED' ? 'text-muted' : ''}`}>{count}</span>
            </Link>
            {cards?.map((application) => (
                <Link
                    key={application.id}
                    to={`/applications/${application.id}`}
                    className={`flex flex-col gap-1 rounded-[0.625rem] border border-line bg-surface p-3 ${lift}`}
                >
                    <span className="truncate text-sm font-semibold">{application.jobTitle}</span>
                    <span className="truncate text-[0.75rem] text-muted">{companyLine(application)}</span>
                </Link>
            ))}
            {cards && count > cards.length && (
                <Link to={`/applications?status=${status}`} className="px-1 text-[0.75rem] text-muted hover:text-ink">
                    +{count - cards.length} more
                </Link>
            )}
            {cards && count === 0 && <span className="px-1 pb-1 text-[0.75rem] text-muted">Nothing here yet</span>}
        </div>
    )
}

// Applications per week: 8 bars, the current week in orange. The bars grow up when they appear.
function WeeklyChart({ weeks }: { weeks: number[] | null }) {
    const barsRef = useRef<HTMLDivElement>(null)

    useLayoutEffect(() => {
        if (!weeks || !barsRef.current || prefersReducedMotion()) return
        const tween = gsap.from(barsRef.current.children, {
            scaleY: 0,
            transformOrigin: 'bottom',
            duration: 0.9,
            ease: 'power3.out',
            stagger: 0.05,
            delay: 0.3,
            clearProps: 'transform',
        })
        return () => {
            tween.progress(1).kill()
        }
    }, [weeks])

    const max = Math.max(...(weeks ?? [0]), 1)
    const description = weeks
        ? `Applications per week, oldest first: ${weeks.join(', ')}. This week: ${weeks[WEEKS - 1]}.`
        : 'Loading the chart'

    return (
        <div className={`${card} flex flex-col gap-4 p-5`}>
            <div className="flex items-baseline justify-between">
                <h2 className="text-[0.9375rem] font-semibold">Applications per week</h2>
                <span className="text-[0.75rem] text-muted">Last 8 weeks</span>
            </div>
            <div ref={barsRef} role="img" aria-label={description} className="flex h-[9.375rem] items-end gap-2.5 border-b border-line">
                {(weeks ?? new Array<number>(WEEKS).fill(0)).map((count, index) => (
                    <div
                        key={index}
                        title={`${plural(count, 'application')}${index === WEEKS - 1 ? ' this week' : ''}`}
                        className={`flex-1 rounded-t-md ${index === WEEKS - 1 ? 'bg-accent' : 'bg-bar'}`}
                        // At least a sliver, so an empty week still shows where it is.
                        style={{ height: count === 0 ? '3px' : `${(count / max) * 100}%` }}
                    />
                ))}
            </div>
        </div>
    )
}

export default Dashboard
