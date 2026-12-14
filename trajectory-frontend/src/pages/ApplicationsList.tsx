import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { listApplications } from '../api/applications'
import { toErrorResponse } from '../api/client'
import EmptyState from '../components/EmptyState'
import Pagination from '../components/Pagination'
import NoResponseBadge from '../components/NoResponseBadge'
import StatusBadge from '../components/StatusBadge'
import { useLiveSummary } from '../hooks/useLiveSummary'
import type { ApplicationStatus, ApplicationSummary, PageResponse } from '../types/api'
import { formatDayMonth, formatRelative, STATUS_LABELS, STATUSES, WORK_MODE_LABELS } from '../utils/labels'
import { STATUS_STYLE } from '../utils/statusStyle'

const SORT_OPTIONS = [
    { value: 'updatedAt,desc', label: 'Last updated' },
    { value: 'applicationDate,desc', label: 'Applied: newest' },
    { value: 'applicationDate,asc', label: 'Applied: oldest' },
]
const PAGE_SIZE = 10
// Hired and Withdrawn get a chip only when something has that status (the design shows the other six).
const OPTIONAL_CHIPS: ApplicationStatus[] = ['HIRED', 'WITHDRAWN']

function ApplicationsList() {
    const { summary, countOf } = useLiveSummary()
    // The filters live in the address bar (?search=java&status=APPLIED&page=1),
    // so refresh, the back button and shared links all keep them.
    const [searchParams, setSearchParams] = useSearchParams()
    const search = searchParams.get('search') ?? ''
    const statuses = searchParams.getAll('status') as ApplicationStatus[]
    const sort = searchParams.get('sort') ?? SORT_OPTIONS[0].value
    const page = Number(searchParams.get('page') ?? '0')

    const [searchText, setSearchText] = useState(search)
    // If the address bar's search changes from outside the box (Back button, a link),
    // copy it into the box. Adjusting state during render is React's recommended way.
    const [lastSearch, setLastSearch] = useState(search)
    if (search !== lastSearch) {
        setLastSearch(search)
        if (searchText.trim() !== search) setSearchText(search)
    }
    const [result, setResult] = useState<PageResponse<ApplicationSummary> | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [reloadKey, setReloadKey] = useState(0)
    // Which filters the list on screen belongs to. While it differs from the current filters, we're loading.
    const [loadedKey, setLoadedKey] = useState<string | null>(null)
    const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

    // Change some filters. Unless the page itself changes, go back to the first page.
    // Starts from the address bar as it is right now, so a delayed search can't undo a newer change.
    const updateParams = (changes: Record<string, string | string[] | null>, replace = false) => {
        const next = new URLSearchParams(window.location.search)
        for (const [key, value] of Object.entries(changes)) {
            next.delete(key)
            if (Array.isArray(value)) {
                value.forEach((v) => next.append(key, v))
            } else if (value) {
                next.set(key, value)
            }
        }
        if (!('page' in changes)) {
            next.delete('page')
        }
        setSearchParams(next, { replace })
    }

    // Wait until typing pauses for 300 ms before searching, instead of on every key.
    const handleSearchChange = (value: string) => {
        setSearchText(value)
        clearTimeout(searchTimer.current)
        searchTimer.current = setTimeout(() => {
            const current = new URLSearchParams(window.location.search).get('search') ?? ''
            if (value.trim() !== current) {
                updateParams({ search: value.trim() || null }, true)
            }
        }, 300)
    }

    // Don't leave a pending search behind when leaving the page.
    useEffect(() => () => clearTimeout(searchTimer.current), [])

    // Load the list whenever the filters in the address bar change.
    const statusKey = statuses.join(',')
    const queryKey = [search, statusKey, sort, page, reloadKey].join('|')
    const loading = loadedKey !== queryKey

    useEffect(() => {
        const controller = new AbortController()
        const statusList = statusKey ? (statusKey.split(',') as ApplicationStatus[]) : []
        listApplications({ search, statuses: statusList, sort, page, size: PAGE_SIZE }, controller.signal)
            .then((data) => {
                setResult(data)
                setError(null)
            })
            .catch((err) => {
                if (!controller.signal.aborted) {
                    setError(toErrorResponse(err).message)
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoadedKey(queryKey)
                }
            })
        return () => controller.abort()
    }, [search, statusKey, sort, page, queryKey])

    // One status at a time, like the design's chips. "All" clears it.
    const pickStatus = (status: ApplicationStatus | null) => updateParams({ status: status ? [status] : [] })
    const selectedStatus = statuses.length === 1 ? statuses[0] : null

    const hasFilters = search !== '' || statuses.length > 0
    const clearFilters = () => {
        clearTimeout(searchTimer.current)
        setSearchText('')
        updateParams({ search: null, status: [] })
    }

    const chips = STATUSES.filter(
        (status) => !OPTIONAL_CHIPS.includes(status) || countOf(status) > 0 || statuses.includes(status),
    )

    return (
        <div className="flex flex-col gap-[1.375rem]">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-col gap-1.5">
                    <h1 className="font-display text-[2rem] font-medium tracking-display sm:text-4xl">Applications</h1>
                    <p className="text-[0.9375rem] text-muted">
                        {summary
                            ? `${summary.counts.total} ${summary.counts.total === 1 ? 'job' : 'jobs'} tracked · ${summary.counts.active} still active`
                            : 'Every job you have logged, in one place.'}
                    </p>
                </div>
                <Link
                    to="/applications/new"
                    className="inline-flex h-11 items-center gap-2 rounded-[0.625rem] bg-button px-[1.125rem] text-sm font-semibold text-on-button"
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" className="size-4">
                        <path d="M12 5v14M5 12h14" />
                    </svg>
                    New application
                </Link>
            </header>

            {/* Search and sort */}
            <div className="flex flex-wrap items-center gap-2.5">
                <label className="flex h-[2.625rem] min-w-0 flex-[1_1_15rem] items-center gap-2 rounded-[0.625rem] border border-line-strong bg-surface px-3 text-muted focus-within:border-accent">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="size-[0.9375rem] shrink-0">
                        <circle cx="11" cy="11" r="7" />
                        <path d="m20 20-4-4" />
                    </svg>
                    <input
                        type="search"
                        value={searchText}
                        onChange={(event) => handleSearchChange(event.target.value)}
                        aria-label="Search by company or job title"
                        placeholder="Search company or job title"
                        className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
                    />
                </label>
                <label className="flex h-[2.625rem] items-center gap-2 rounded-[0.625rem] border border-line-strong bg-surface px-3 text-[0.8125rem] text-muted focus-within:border-accent">
                    Sort
                    <select
                        value={sort}
                        onChange={(event) => updateParams({ sort: event.target.value })}
                        className="cursor-pointer bg-transparent text-[0.8125rem] font-semibold text-ink outline-none"
                    >
                        {SORT_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            {/* Status chips with counts */}
            <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
                <Chip selected={statuses.length === 0} onClick={() => pickStatus(null)} label="All" count={summary?.counts.total} />
                {chips.map((status) => (
                    <Chip
                        key={status}
                        selected={selectedStatus === status}
                        onClick={() => pickStatus(status)}
                        label={STATUS_LABELS[status]}
                        count={summary ? countOf(status) : undefined}
                    />
                ))}
            </div>

            {/* The list */}
            {error && !loading ? (
                <EmptyState
                    title="Couldn't load your applications"
                    action={
                        <button
                            type="button"
                            onClick={() => setReloadKey(reloadKey + 1)}
                            className="h-11 rounded-[0.625rem] bg-button px-[1.125rem] text-sm font-semibold text-on-button"
                        >
                            Try again
                        </button>
                    }
                >
                    {error}
                </EmptyState>
            ) : loading && !result ? (
                <p className="py-16 text-center text-muted">Loading your applications…</p>
            ) : result && result.content.length === 0 ? (
                hasFilters ? (
                    <EmptyState
                        title="No applications match"
                        action={
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="h-11 rounded-[0.625rem] border border-line-strong bg-surface px-4 text-sm font-semibold"
                            >
                                Clear filters
                            </button>
                        }
                    >
                        Try a different search or status.
                    </EmptyState>
                ) : (
                    <EmptyState
                        title="Your trajectory starts here"
                        action={
                            <Link
                                to="/applications/new"
                                className="inline-flex h-11 items-center rounded-[0.625rem] bg-button px-[1.125rem] text-sm font-semibold text-on-button"
                            >
                                Add your first application
                            </Link>
                        }
                    >
                        Log the first job you have applied for, and watch it move along the route.
                    </EmptyState>
                )
            ) : (
                result && (
                    <div className={`flex flex-col gap-[1.375rem] transition-opacity ${loading ? 'opacity-60' : ''}`}>
                        {/* Wide table; on a phone it scrolls sideways inside its card */}
                        <div className="overflow-x-auto rounded-panel border border-line bg-surface">
                            <table className="w-full min-w-[40rem] border-collapse text-sm">
                                <thead>
                                    <tr className="text-left text-[0.75rem] tracking-[0.05em] text-muted uppercase">
                                        <th scope="col" className="px-[1.125rem] py-3 font-semibold">Company and role</th>
                                        <th scope="col" className="px-2.5 py-3 font-semibold">Status</th>
                                        <th scope="col" className="px-2.5 py-3 font-semibold">Applied</th>
                                        <th scope="col" className="px-[1.125rem] py-3 text-right font-semibold">Updated</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {result.content.map((application) => (
                                        <Row key={application.id} application={application} />
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination
                            page={result.page}
                            totalPages={result.totalPages}
                            totalElements={result.totalElements}
                            size={result.size}
                            onChange={(next) => updateParams({ page: String(next) })}
                        />
                    </div>
                )
            )}
        </div>
    )
}

function Chip({ selected, onClick, label, count }: { selected: boolean; onClick: () => void; label: string; count?: number }) {
    return (
        <button
            type="button"
            aria-pressed={selected}
            onClick={onClick}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] font-medium transition-colors ${
                selected ? 'border-block bg-block text-on-block' : 'border-line-strong bg-surface text-ink-soft hover:text-ink'
            }`}
        >
            {label}
            {count !== undefined && <span className="opacity-70">{count}</span>}
        </button>
    )
}

// One row. The whole row is clickable: the job title's link stretches over it (the "after" layer).
function Row({ application }: { application: ApplicationSummary }) {
    const style = STATUS_STYLE[application.status]
    const place = application.location ?? (application.workMode && WORK_MODE_LABELS[application.workMode])
    return (
        <tr className="relative border-t border-line transition-colors hover:bg-surface-2/60">
            <td className="px-[1.125rem] py-3">
                <div className="flex items-center gap-3">
                    <span
                        aria-hidden="true"
                        className={`flex size-9 shrink-0 items-center justify-center rounded-[0.625rem] font-bold ${style.soft} ${style.ink}`}
                    >
                        {application.companyName.charAt(0).toUpperCase()}
                    </span>
                    <div className="flex min-w-0 flex-col">
                        <Link
                            to={`/applications/${application.id}`}
                            className="font-semibold text-ink after:absolute after:inset-0 after:content-['']"
                        >
                            {application.jobTitle}
                        </Link>
                        <span className="text-[0.8125rem] text-muted">
                            {[application.companyName, place].filter(Boolean).join(' · ')}
                        </span>
                    </div>
                </div>
            </td>
            <td className="px-2.5 py-3">
                <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={application.status} />
                    {application.noResponse && <NoResponseBadge />}
                </div>
            </td>
            <td className="px-2.5 py-3 whitespace-nowrap text-ink-soft">
                {application.applicationDate ? formatDayMonth(application.applicationDate) : '—'}
            </td>
            <td className="px-[1.125rem] py-3 text-right whitespace-nowrap text-muted">{formatRelative(application.updatedAt)}</td>
        </tr>
    )
}

export default ApplicationsList
