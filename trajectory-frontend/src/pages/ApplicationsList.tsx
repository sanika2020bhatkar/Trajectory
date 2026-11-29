import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { listApplications } from '../api/applications'
import { toErrorResponse } from '../api/client'
import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'
import Pagination from '../components/Pagination'
import Select from '../components/Select'
import StatusBadge from '../components/StatusBadge'
import type { ApplicationStatus, ApplicationSummary, PageResponse } from '../types/api'
import { formatDate, STATUS_LABELS, STATUSES, WORK_MODE_LABELS } from '../utils/labels'

const SORT_OPTIONS = [
    { value: 'updatedAt,desc', label: 'Recently updated' },
    { value: 'applicationDate,desc', label: 'Applied: newest first' },
    { value: 'applicationDate,asc', label: 'Applied: oldest first' },
]
const PAGE_SIZE = 10

function ApplicationsList() {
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

    const toggleStatus = (status: ApplicationStatus) => {
        const next = statuses.includes(status) ? statuses.filter((s) => s !== status) : [...statuses, status]
        updateParams({ status: next })
    }

    const hasFilters = search !== '' || statuses.length > 0

    return (
        <div className="flex flex-col gap-8">
            <div className="flex flex-wrap items-end justify-between gap-6">
                <PageHeader eyebrow="Applications" title="All your applications">
                    {result ? `${result.totalElements} in total` : 'Every job you have logged, in one place.'}
                </PageHeader>
                <Link
                    to="/applications/new"
                    className="inline-flex h-13 items-center rounded-full bg-button px-6 font-semibold text-on-button"
                >
                    + Add application
                </Link>
            </div>

            {/* Search and sort */}
            <div className="flex flex-wrap gap-3">
                <label className="flex min-w-0 flex-[1_1_320px] flex-col gap-2 text-sm font-medium">
                    Search
                    <input
                        type="search"
                        value={searchText}
                        onChange={(event) => handleSearchChange(event.target.value)}
                        placeholder="Company or job title"
                        className="h-13 rounded-2xl border border-line-strong bg-surface px-4 text-base outline-none focus:border-accent"
                    />
                </label>
                <label className="flex flex-[0_1_260px] flex-col gap-2 text-sm font-medium">
                    Sort by
                    <Select value={sort} onChange={(event) => updateParams({ sort: event.target.value })}>
                        {SORT_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </Select>
                </label>
            </div>

            {/* Status filter chips */}
            <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium">Status</span>
                    {hasFilters && (
                        <button
                            type="button"
                            onClick={() => {
                                clearTimeout(searchTimer.current)
                                setSearchText('')
                                updateParams({ search: null, status: [] })
                            }}
                            className="text-sm font-semibold text-accent-text"
                        >
                            Clear filters
                        </button>
                    )}
                </div>
                <div className="flex flex-wrap gap-2">
                    {STATUSES.map((status) => {
                        const selected = statuses.includes(status)
                        return (
                            <button
                                key={status}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => toggleStatus(status)}
                                className={
                                    selected
                                        ? 'h-11 rounded-full bg-block px-4 text-sm font-semibold text-on-block'
                                        : 'h-11 rounded-full border border-line-strong px-4 text-sm font-medium hover:bg-surface'
                                }
                            >
                                {STATUS_LABELS[status]}
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* The list */}
            {error && !loading ? (
                <EmptyState
                    title="Couldn't load your applications"
                    action={
                        <button
                            type="button"
                            onClick={() => setReloadKey(reloadKey + 1)}
                            className="h-12 rounded-full bg-button px-6 font-semibold text-on-button"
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
                    <EmptyState title="No applications match your filters">
                        Try a different search, or clear the filters to see everything.
                    </EmptyState>
                ) : (
                    <EmptyState
                        title="Your trajectory starts here"
                        action={
                            <Link
                                to="/applications/new"
                                className="inline-flex h-12 items-center rounded-full bg-button px-6 font-semibold text-on-button"
                            >
                                + Add your first application
                            </Link>
                        }
                    >
                        Log the first job you have applied for, and watch it move along the route.
                    </EmptyState>
                )
            ) : (
                result && (
                    <div className={`flex flex-col gap-6 transition-opacity ${loading ? 'opacity-60' : ''}`}>
                        <ul className="flex flex-col overflow-hidden rounded-card bg-surface">
                            {result.content.map((application) => (
                                <li key={application.id} className="border-t border-line first:border-t-0">
                                    <Link
                                        to={`/applications/${application.id}`}
                                        className="flex flex-wrap items-center gap-4 px-5 py-4 hover:bg-surface-2 sm:flex-nowrap sm:px-6"
                                    >
                                        <span
                                            aria-hidden="true"
                                            className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface-2 font-display text-lg font-bold"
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
                                        <span className="text-sm whitespace-nowrap text-muted">
                                            {application.applicationDate ? formatDate(application.applicationDate) : 'Not applied yet'}
                                        </span>
                                        <StatusBadge status={application.status} />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        <Pagination
                            page={result.page}
                            totalPages={result.totalPages}
                            onChange={(next) => updateParams({ page: String(next) })}
                        />
                    </div>
                )
            )}
        </div>
    )
}

export default ApplicationsList