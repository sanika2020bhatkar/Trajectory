import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { getDashboardSummary } from '../api/dashboard'
import { toErrorResponse } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import EmptyState from '../components/EmptyState'
import StatusBadge from '../components/StatusBadge'
import type { ApplicationStatus, DashboardSummary } from '../types/api'
import { STATUS_LABELS, WORK_MODE_LABELS } from '../utils/labels'

// The six stops of the route, left to right. Not selected and Withdrawn are "exits".
const ROUTE: ApplicationStatus[] = ['SAVED', 'APPLIED', 'IN_PROGRESS', 'INTERVIEW', 'OFFER_RECEIVED', 'HIRED']
const EXITS: ApplicationStatus[] = ['NOT_SELECTED', 'WITHDRAWN']
// The stops worth celebrating get the burnt-orange pop.
const HIGHLIGHT: ApplicationStatus[] = ['INTERVIEW', 'OFFER_RECEIVED', 'HIRED']

const addButton = (
    <Link
        to="/applications/new"
        className="inline-flex h-13 items-center gap-2 rounded-full bg-button px-6 font-semibold text-on-button"
    >
        <span aria-hidden="true" className="text-xl leading-none">+</span> Add application
    </Link>
)

function greeting(): string {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
}

// 1 -> "1 interview", 3 -> "3 interviews"
function plural(count: number, word: string): string {
    return `${count} ${word}${count === 1 ? '' : 's'}`
}

// Link to the applications list, already filtered to one status.
function statusLink(status: ApplicationStatus): string {
    return `/applications?status=${status}`
}

function Dashboard() {
    const { user } = useAuth()
    const firstName = user?.fullName.split(' ')[0] ?? ''

    const [summary, setSummary] = useState<DashboardSummary | null>(null)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        let ignore = false
        getDashboardSummary()
            .then((data) => {
                if (!ignore) setSummary(data)
            })
            .catch((err) => {
                if (!ignore) setError(toErrorResponse(err).message)
            })
        return () => {
            ignore = true
        }
    }, [])

    if (error) {
        return <EmptyState title="Couldn't load your dashboard">{error}</EmptyState>
    }

    if (!summary) {
        return <p className="py-16 text-center text-muted">Loading your dashboard…</p>
    }

    const { counts, statusDistribution, recentApplications } = summary

    // Brand-new user: one friendly prompt instead of a wall of zeros (FR-DSH-05).
    if (counts.total === 0) {
        return (
            <div className="flex flex-col gap-8">
                <p className="text-muted">
                    {greeting()}, {firstName}
                </p>
                <EmptyState title="Your route starts here" action={addButton}>
                    Add your first application and watch it travel from Saved to Hired.
                </EmptyState>
            </div>
        )
    }

    // statusDistribution always has all 8 statuses, so a lookup never misses.
    const countOf = (status: ApplicationStatus) =>
        statusDistribution.find((entry) => entry.status === status)?.count ?? 0
    const maxCount = Math.max(...statusDistribution.map((entry) => entry.count), 1)

    const stats = [
        { label: 'Total', value: counts.total, hint: 'since you started' },
        { label: 'Active', value: counts.active, hint: 'still in play' },
        { label: 'Interviews', value: counts.interviews, hint: 'at interview stage' },
        { label: 'Offers', value: counts.offers, hint: 'offers and hires' },
        { label: 'Closed', value: counts.closed, hint: 'not selected or withdrawn' },
    ]

    return (
        <div className="flex flex-col gap-10">
            {/* Hero: the one number that matters most, in orange */}
            <section className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
                <div className="flex max-w-3xl flex-col gap-4">
                    <p className="text-muted">
                        {greeting()}, {firstName}
                    </p>
                    <h1 className="font-display text-5xl leading-[0.95] font-extrabold tracking-tight sm:text-7xl">
                        <span className="text-accent">{counts.active}</span>{' '}
                        {counts.active === 1 ? 'application' : 'applications'} in flight.
                    </h1>
                    <p className="text-lg text-muted">
                        {plural(counts.interviews, 'interview')} and {plural(counts.offers, 'offer')} on the way. Keep the
                        momentum going.
                    </p>
                </div>
                <div className="flex flex-wrap gap-3">
                    {addButton}
                    <Link
                        to="/applications"
                        className="inline-flex h-13 items-center rounded-full border border-line-strong px-6 font-medium"
                    >
                        View all
                    </Link>
                </div>
            </section>

            {/* Stat cards */}
            <section aria-label="Summary" className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
                {stats.map((stat) => (
                    <div key={stat.label} className="flex flex-col gap-2 rounded-3xl bg-surface px-6 py-5">
                        <span className="text-sm font-medium text-muted">{stat.label}</span>
                        <span className="font-display text-5xl leading-none font-bold">{stat.value}</span>
                        <span className="text-sm text-muted">{stat.hint}</span>
                    </div>
                ))}
            </section>

            {/* The pipeline drawn as a transit line */}
            <section className="flex flex-col gap-7 rounded-card bg-block p-6 text-on-block sm:p-8">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <h2 className="font-display text-3xl font-bold">Your route</h2>
                    <p className="text-sm text-on-block-muted">Every application travels this line, left to right</p>
                </div>
                <div className="overflow-x-auto">
                    <ol className="relative grid min-w-[40rem] grid-cols-6 gap-2">
                        <span
                            aria-hidden="true"
                            className="absolute top-[4.6rem] right-[8%] left-[8%] h-[3px] rounded-full bg-on-block-muted/40"
                        />
                        {ROUTE.map((status) => {
                            const on = HIGHLIGHT.includes(status)
                            return (
                                <li key={status}>
                                    <Link
                                        to={statusLink(status)}
                                        className="relative flex flex-col items-center gap-3 rounded-2xl py-1 text-center hover:bg-on-block/5"
                                    >
                                        <span
                                            className={`font-display h-11 text-[2.5rem] leading-none font-extrabold ${
                                                on ? 'text-accent' : ''
                                            }`}
                                        >
                                            {countOf(status)}
                                        </span>
                                        <span
                                            aria-hidden="true"
                                            className={`size-[26px] rounded-full ${
                                                on
                                                    ? 'bg-accent ring-[7px] ring-accent/25'
                                                    : 'border-[3px] border-on-block-muted/60 bg-block'
                                            }`}
                                        />
                                        <span className="text-sm font-medium">{STATUS_LABELS[status]}</span>
                                    </Link>
                                </li>
                            )
                        })}
                    </ol>
                </div>
                <div className="flex flex-wrap items-center gap-3 border-t border-dashed border-on-block-muted/40 pt-5">
                    <span className="text-sm text-on-block-muted">Exits</span>
                    {EXITS.map((status) => (
                        <Link
                            key={status}
                            to={statusLink(status)}
                            className="inline-flex h-9 items-center gap-2 rounded-full border border-on-block-muted/40 px-4 text-sm hover:bg-on-block/5"
                        >
                            {STATUS_LABELS[status]} <strong>{countOf(status)}</strong>
                        </Link>
                    ))}
                </div>
            </section>

            {/* Recent activity and the status mix chart */}
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
                <Card title="Recently updated" action={<Link to="/applications" className="text-sm font-medium text-accent-text">See all</Link>}>
                    <ul>
                        {recentApplications.map((application) => (
                            <li key={application.id} className="border-t border-line">
                                <Link to={`/applications/${application.id}`} className="flex items-center gap-4 py-4">
                                    <span
                                        aria-hidden="true"
                                        className="font-display hidden size-11 shrink-0 sm:flex items-center justify-center rounded-2xl bg-surface-2 text-lg font-bold"
                                    >
                                        {application.companyName.charAt(0).toUpperCase()}
                                    </span>
                                    <span className="flex min-w-0 grow flex-col gap-1">
                                        <span className="truncate font-semibold">{application.jobTitle}</span>
                                        <span className="truncate text-sm text-muted">
                                            {[
                                                application.companyName,
                                                application.location,
                                                application.workMode && WORK_MODE_LABELS[application.workMode],
                                            ]
                                                .filter(Boolean)
                                                .join(' · ')}
                                        </span>
                                    </span>
                                    <StatusBadge status={application.status} />
                                </Link>
                            </li>
                        ))}
                    </ul>
                </Card>

                <Card title="Status mix">
                    <ul className="flex flex-col gap-4">
                        {statusDistribution.map(({ status, count }) => (
                            <li key={status} className="grid grid-cols-[7rem_minmax(0,1fr)_1.5rem] items-center gap-3">
                                <span className="text-sm text-muted">{STATUS_LABELS[status]}</span>
                                <span className="block h-2.5 overflow-hidden rounded-full bg-line">
                                    <span
                                        className={`block h-full rounded-full ${
                                            HIGHLIGHT.includes(status) ? 'bg-accent' : 'bg-line-strong'
                                        }`}
                                        style={{ width: `${(count / maxCount) * 100}%` }}
                                    />
                                </span>
                                <span className="text-right text-sm font-semibold">{count}</span>
                            </li>
                        ))}
                    </ul>
                </Card>
            </div>
        </div>
    )
}

function Card({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
    return (
        <section className="flex flex-col gap-4 rounded-card bg-surface p-6 sm:p-7">
            <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-display text-2xl font-bold">{title}</h2>
                {action}
            </div>
            {children}
        </section>
    )
}

export default Dashboard