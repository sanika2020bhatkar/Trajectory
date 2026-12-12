import { useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { usePageEnter } from '../motion/usePageEnter'
import AccountMenu from './AccountMenu'
import Logo from './Logo'

const links = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/applications', label: 'Applications' },
    { to: '/resumes', label: 'Resumes' },
]

function Layout() {
    const location = useLocation()
    const mainRef = useRef<HTMLElement>(null)
    // Sections of each page slide in when it opens.
    usePageEnter(mainRef, location.pathname)

    return (
        <div className="min-h-screen bg-page text-ink">
            <header className="border-b border-line">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-3 px-6 py-4">
                    <Logo to="/dashboard" />

                    <nav aria-label="Main" className="order-3 flex w-full flex-wrap gap-1 sm:order-none sm:w-auto sm:grow">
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

                    {/* Profile, Security, theme and Log out live in the avatar menu. */}
                    <div className="ml-auto sm:ml-0">
                        <AccountMenu />
                    </div>
                </div>
            </header>

            <main ref={mainRef} className="mx-auto max-w-6xl px-6 py-12">
                <Outlet />
            </main>
        </div>
    )
}

export default Layout
