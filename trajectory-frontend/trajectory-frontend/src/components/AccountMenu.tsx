import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { useTheme } from '../theme/ThemeContext'
import { initials } from '../utils/labels'

const itemClass =
    'flex h-11 w-full items-center gap-3 rounded-[0.625rem] px-3 text-left text-sm font-medium text-ink outline-none hover:bg-surface-2 focus-visible:bg-surface-2'

// The account button at the bottom of the sidebar: avatar, name and email. Clicking it opens a
// small menu above it: Settings, theme and Log out.
// Closes on a click outside, on Esc, or after choosing an item. Arrow keys move between items.
function AccountMenu() {
    const { user, logout } = useAuth()
    const { resolvedTheme, setTheme } = useTheme()
    const navigate = useNavigate()
    const { pathname } = useLocation()
    const [open, setOpen] = useState(false)
    const wrapperRef = useRef<HTMLDivElement>(null)
    const buttonRef = useRef<HTMLButtonElement>(null)
    const menuRef = useRef<HTMLDivElement>(null)

    const dark = resolvedTheme === 'dark'
    const onSettingsPage = pathname.startsWith('/settings')

    const items = () => Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])

    const close = (returnFocus = false) => {
        setOpen(false)
        if (returnFocus) buttonRef.current?.focus()
    }

    // While open: a click anywhere outside the menu closes it.
    useEffect(() => {
        if (!open) return
        const onPointerDown = (event: PointerEvent) => {
            if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false)
        }
        document.addEventListener('pointerdown', onPointerDown)
        return () => document.removeEventListener('pointerdown', onPointerDown)
    }, [open])

    // When it opens, put the keyboard focus on the first item.
    useEffect(() => {
        if (open) items()[0]?.focus()
    }, [open])

    const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const all = items()
        const index = all.indexOf(document.activeElement as HTMLElement)
        if (event.key === 'Escape') {
            event.preventDefault()
            close(true)
        } else if (event.key === 'ArrowDown') {
            event.preventDefault()
            all[(index + 1) % all.length]?.focus()
        } else if (event.key === 'ArrowUp') {
            event.preventDefault()
            all[(index - 1 + all.length) % all.length]?.focus()
        } else if (event.key === 'Tab') {
            setOpen(false)
        }
    }

    const handleLogout = () => {
        setOpen(false)
        navigate('/login', { replace: true })
        logout()
    }

    if (!user) return null

    return (
        <div ref={wrapperRef} className="relative">
            <button
                ref={buttonRef}
                type="button"
                onClick={() => setOpen((value) => !value)}
                onKeyDown={(event) => {
                    if (event.key === 'ArrowUp' && !open) {
                        event.preventDefault()
                        setOpen(true)
                    }
                }}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label={`Account menu for ${user.fullName}`}
                className={`flex w-full items-center gap-2.5 rounded-[0.625rem] border border-line p-2.5 text-left transition-colors hover:bg-surface ${
                    open || onSettingsPage ? 'bg-surface' : 'bg-surface/60'
                }`}
            >
                <span
                    aria-hidden="true"
                    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-[0.8125rem] font-semibold text-white"
                >
                    {initials(user.fullName)}
                </span>
                <span className="flex min-w-0 flex-col">
                    <span className="truncate text-[0.8125rem] font-semibold">{user.fullName}</span>
                    <span className="truncate text-xs text-muted">Settings · Log out</span>
                </span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="ml-auto shrink-0 text-muted">
                    <path d="m7 15 5 5 5-5M7 9l5-5 5 5" />
                </svg>
            </button>

            {open && (
                <div
                    ref={menuRef}
                    role="menu"
                    aria-label="Account"
                    onKeyDown={onMenuKeyDown}
                    className="absolute bottom-full left-0 z-20 mb-2 flex w-full min-w-56 flex-col gap-1 rounded-panel border border-line bg-surface p-2 shadow-xl shadow-black/10"
                >
                    <Link to="/settings/profile" role="menuitem" onClick={() => close()} className={itemClass}>
                        <Icon path="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
                        Settings
                    </Link>
                    <button type="button" role="menuitem" onClick={() => setTheme(dark ? 'light' : 'dark')} className={itemClass}>
                        {dark ? (
                            <Icon path="M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
                        ) : (
                            <Icon path="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
                        )}
                        {dark ? 'Light mode' : 'Dark mode'}
                    </button>
                    <div className="h-px bg-line" role="separator" />
                    <button type="button" role="menuitem" onClick={handleLogout} className={`${itemClass} text-accent-text`}>
                        <Icon path="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
                        Log out
                    </button>
                </div>
            )}
        </div>
    )
}

function Icon({ path }: { path: string }) {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-muted">
            <path d={path} />
        </svg>
    )
}

export default AccountMenu
