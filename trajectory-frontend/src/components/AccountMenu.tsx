import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { useTheme } from '../theme/ThemeContext'

const itemClass =
    'flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left font-medium text-ink outline-none hover:bg-surface-2 focus-visible:bg-surface-2'

// Click the avatar circle to open a small menu: Profile, Security, theme and Log out.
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
    const onAccountPage = pathname === '/profile' || pathname === '/security'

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
                    if (event.key === 'ArrowDown' && !open) {
                        event.preventDefault()
                        setOpen(true)
                    }
                }}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label={`Account menu for ${user.fullName}`}
                className={`flex h-11 items-center gap-1.5 rounded-full p-1 pr-2.5 transition-colors hover:bg-surface ${
                    open || onAccountPage ? 'bg-surface' : ''
                }`}
            >
                <span
                    aria-hidden="true"
                    className={`flex size-9 items-center justify-center rounded-full font-semibold ${
                        onAccountPage ? 'bg-accent text-on-button' : 'bg-surface-2'
                    }`}
                >
                    {user.fullName.charAt(0).toUpperCase()}
                </span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`text-muted transition-transform ${open ? 'rotate-180' : ''}`}>
                    <path d="m6 9 6 6 6-6" />
                </svg>
            </button>

            {open && (
                <div
                    ref={menuRef}
                    role="menu"
                    aria-label="Account"
                    onKeyDown={onMenuKeyDown}
                    className="absolute top-full right-0 z-20 mt-2 flex w-64 flex-col gap-1 rounded-2xl border border-line bg-surface p-2 shadow-xl shadow-black/10"
                >
                    <div className="flex flex-col px-3 pt-2 pb-3">
                        <span className="truncate font-semibold">{user.fullName}</span>
                        <span className="truncate text-sm text-muted">{user.email}</span>
                    </div>
                    <div className="h-px bg-line" role="separator" />
                    <Link to="/profile" role="menuitem" onClick={() => close()} className={itemClass}>
                        <Icon path="M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10z" />
                        Profile
                    </Link>
                    <Link to="/security" role="menuitem" onClick={() => close()} className={itemClass}>
                        <Icon path="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        Security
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
