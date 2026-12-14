import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import type { LiveSummary } from '../hooks/useLiveSummary'
import type { ApplicationStatus } from '../types/api'
import { STATUS_LABELS } from '../utils/labels'
import { STATUS_STYLE } from '../utils/statusStyle'
import AccountMenu from './AccountMenu'
import Logo from './Logo'

type NavItem = {
    to: string
    label: string
    icon: string // SVG drawing commands for the small line icon
    count?: (live: LiveSummary) => number | null
    // An orange pill that asks for attention, shown when above 0 (v1.6: follow-ups due).
    alert?: (live: LiveSummary) => { count: number; label: string } | null
}

// The pages in the main navigation.
const LINKS: NavItem[] = [
    {
        to: '/dashboard',
        label: 'Dashboard',
        alert: (live) => {
            const due = live.summary?.counts.followUpsDue ?? 0
            return due > 0 ? { count: due, label: `${due} follow-up${due === 1 ? '' : 's'} due` } : null
        },
        icon: 'M4.5 3h4A1.5 1.5 0 0 1 10 4.5v6A1.5 1.5 0 0 1 8.5 12h-4A1.5 1.5 0 0 1 3 10.5v-6A1.5 1.5 0 0 1 4.5 3zM15.5 3h4A1.5 1.5 0 0 1 21 4.5v2A1.5 1.5 0 0 1 19.5 8h-4A1.5 1.5 0 0 1 14 6.5v-2A1.5 1.5 0 0 1 15.5 3zM15.5 12h4a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-6a1.5 1.5 0 0 1 1.5-1.5zM4.5 16h4A1.5 1.5 0 0 1 10 17.5v2A1.5 1.5 0 0 1 8.5 21h-4A1.5 1.5 0 0 1 3 19.5v-2A1.5 1.5 0 0 1 4.5 16z',
    },
    {
        to: '/applications',
        label: 'Applications',
        icon: 'M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2',
        count: (live) => live.summary?.counts.total ?? null,
    },
    {
        to: '/resumes',
        label: 'Resumes',
        icon: 'M6 2h9l5 5v15H6zM14 2v6h6M9 13h7M9 17h5',
        count: (live) => live.resumeCount,
    },
    {
        to: '/details',
        label: 'My Details',
        icon: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM9.5 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6.5 16c.6-1.6 1.8-2.5 3-2.5s2.4.9 3 2.5M15 9h2.5M15 13h2.5',
    },
]

// The "Pipeline" shortcuts: each opens the Applications list filtered to that status.
const PIPELINE: ApplicationStatus[] = ['APPLIED', 'INTERVIEW', 'OFFER_RECEIVED']

type SidebarContentProps = {
    live: LiveSummary
    // Only the always-visible sidebar listens for Ctrl+K (the phone menu is closed most of the time).
    shortcut?: boolean
}

// What the sidebar holds: logo, search, navigation with counts, the pipeline, and the account
// button at the bottom. Used twice: in the fixed sidebar on wide screens and in the phone menu.
export function SidebarContent({ live, shortcut = false }: SidebarContentProps) {
    const { pathname, search } = useLocation()
    const activeStatus = pathname === '/applications' ? new URLSearchParams(search).getAll('status') : []

    return (
        <div className="flex h-full flex-col gap-1 overflow-y-auto px-3.5 py-5">
            <div className="px-2.5 pt-1.5 pb-[1.125rem]">
                <Logo to="/dashboard" small />
            </div>

            <SearchBox shortcut={shortcut} />

            <nav aria-label="Main" className="flex flex-col gap-1">
                {LINKS.map((link) => {
                    const count = link.count?.(live) ?? null
                    const alert = link.alert?.(live) ?? null
                    return (
                        <NavLink
                            key={link.to}
                            to={link.to}
                            // "Applications" is highlighted on the full list, not when a pipeline shortcut is open.
                            className={({ isActive }) =>
                                `flex items-center gap-2.5 rounded-lg px-2.5 py-[0.5625rem] text-sm transition-colors ${
                                    isActive && activeStatus.length === 0
                                        ? 'bg-line font-semibold text-ink'
                                        : 'text-ink-soft hover:bg-line/60 hover:text-ink'
                                }`
                            }
                        >
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-[1.0625rem] shrink-0">
                                <path d={link.icon} />
                            </svg>
                            {link.label}
                            {count !== null && <span className="ml-auto text-[0.75rem] font-normal text-muted">{count}</span>}
                            {alert && (
                                <span
                                    title={alert.label}
                                    className="ml-auto rounded-full bg-accent px-2 py-px text-[0.6875rem] font-semibold text-on-button"
                                >
                                    {alert.count}
                                    <span className="sr-only"> {alert.label}</span>
                                </span>
                            )}
                        </NavLink>
                    )
                })}
            </nav>

            <h2 className="px-2.5 pt-[1.375rem] pb-1.5 text-[0.6875rem] font-semibold tracking-[0.08em] text-muted uppercase">
                Pipeline
            </h2>
            <nav aria-label="Pipeline" className="flex flex-col gap-1">
                {PIPELINE.map((status) => {
                    const active = activeStatus.length === 1 && activeStatus[0] === status
                    return (
                        // A plain Link: NavLink would mark all three as current on any Applications page.
                        <Link
                            key={status}
                            to={`/applications?status=${status}`}
                            aria-current={active ? 'page' : undefined}
                            className={`flex items-center gap-2.5 rounded-lg px-2.5 py-[0.4375rem] text-[0.8125rem] transition-colors ${
                                active ? 'bg-line font-semibold text-ink' : 'text-ink-soft hover:bg-line/60 hover:text-ink'
                            }`}
                        >
                            <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${STATUS_STYLE[status].dot}`} />
                            {STATUS_LABELS[status]}
                            {live.summary && <span className="ml-auto text-muted">{live.countOf(status)}</span>}
                        </Link>
                    )
                })}
            </nav>

            {/* Pushed to the bottom */}
            <div className="mt-auto pt-4">
                <AccountMenu />
            </div>
        </div>
    )
}

// "Search applications": Enter opens the Applications list with that search.
// Ctrl+K (Cmd+K on a Mac) jumps here from anywhere.
function SearchBox({ shortcut }: { shortcut: boolean }) {
    const navigate = useNavigate()
    const [text, setText] = useState('')
    const inputRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        if (!shortcut) return
        const onKeyDown = (event: KeyboardEvent) => {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault()
                inputRef.current?.focus()
            }
        }
        document.addEventListener('keydown', onKeyDown)
        return () => document.removeEventListener('keydown', onKeyDown)
    }, [shortcut])

    const onSubmit = (event: FormEvent) => {
        event.preventDefault()
        const query = text.trim()
        navigate(query ? `/applications?search=${encodeURIComponent(query)}` : '/applications')
        setText('')
        inputRef.current?.blur()
    }

    return (
        <form role="search" onSubmit={onSubmit} className="mb-2.5">
            <label className="flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-2 py-2 text-[0.8125rem] text-muted focus-within:border-accent">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="size-3.5 shrink-0">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-4-4" />
                </svg>
                <input
                    ref={inputRef}
                    type="search"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    aria-label="Search applications"
                    placeholder="Search applications"
                    className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
                />
                {shortcut && (
                    <kbd className="shrink-0 rounded border border-line-strong px-1 py-px font-sans text-[0.6875rem]">Ctrl K</kbd>
                )}
            </label>
        </form>
    )
}

// The sidebar on wide screens (from 1024 px): always visible, stays in place while the page scrolls.
function Sidebar({ live }: { live: LiveSummary }) {
    return (
        <aside className="sticky top-0 hidden h-screen w-[15.5rem] shrink-0 border-r border-line bg-surface-2 lg:block">
            <SidebarContent live={live} shortcut />
        </aside>
    )
}

export default Sidebar
