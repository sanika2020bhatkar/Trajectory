import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import Logo from './Logo'

const links = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/applications', label: 'Applications' },
    { to: '/profile', label: 'Profile' },
]

function Layout() {
    const [dark, setDark] = useState(false)

    useEffect(() => {
        document.documentElement.classList.toggle('dark', dark)
    }, [dark])

    return (
        <div className="min-h-screen bg-page text-ink">
            <header className="border-b border-line">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-3 px-6 py-4">
                    <Logo to="/dashboard" />

                    <nav aria-label="Main" className="flex grow flex-wrap gap-1">
                        {links.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                className={({ isActive }) =>
                                    isActive
                                        ? 'rounded-xl bg-surface px-3.5 py-2.5 font-semibold'
                                        : 'rounded-xl px-3.5 py-2.5 font-medium text-muted hover:text-ink'
                                }
                            >
                                {link.label}
                            </NavLink>
                        ))}
                    </nav>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setDark(!dark)}
                            className="h-11 rounded-full border border-line px-4 text-sm font-medium hover:bg-surface"
                        >
                            {dark ? 'Light mode' : 'Dark mode'}
                        </button>
                        <Link
                            to="/"
                            className="flex h-11 items-center rounded-full px-4 text-sm font-medium text-muted hover:text-ink"
                        >
                            Log out
                        </Link>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-6xl px-6 py-12">
                <Outlet />
            </main>
        </div>
    )
}

export default Layout