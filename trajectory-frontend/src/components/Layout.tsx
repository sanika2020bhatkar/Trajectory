import { NavLink, Outlet, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { useTheme } from '../theme/ThemeContext'
import Logo from './Logo'

const links = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/applications', label: 'Applications' },
    { to: '/resumes', label: 'Resumes' },
    { to: '/profile', label: 'Profile' },
]

function Layout() {
    const { user, logout } = useAuth()
    const { resolvedTheme, setTheme } = useTheme()
    const navigate = useNavigate()
    const dark = resolvedTheme === 'dark'

    const handleLogout = () => {
        navigate('/login', { replace: true })
        logout()
    }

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
                            onClick={() => setTheme(dark ? 'light' : 'dark')}
                            className="h-11 rounded-full border border-line px-4 text-sm font-medium hover:bg-surface"
                        >
                            {dark ? 'Light mode' : 'Dark mode'}
                        </button>
                        <span
                            role="img"
                            aria-label={`Signed in as ${user?.fullName}`}
                            title={user?.fullName}
                            className="flex size-11 items-center justify-center rounded-full bg-surface-2 font-semibold"
                        >
                            {user?.fullName.charAt(0).toUpperCase()}
                        </span>
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="h-11 rounded-full px-4 text-sm font-medium text-muted hover:text-ink"
                        >
                            Log out
                        </button>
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