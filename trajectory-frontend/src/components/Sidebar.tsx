import { NavLink } from 'react-router'
import AccountMenu from './AccountMenu'
import Logo from './Logo'

// The pages in the main navigation, each with a small line icon (an SVG path).
const LINKS = [
    {
        to: '/dashboard',
        label: 'Dashboard',
        icon: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
    },
    {
        to: '/applications',
        label: 'Applications',
        icon: 'M3 7h18v13H3zM9 7V4h6v3',
    },
    {
        to: '/resumes',
        label: 'Resumes',
        icon: 'M6 2h9l5 5v15H6zM14 2v6h6M9 13h7M9 17h5',
    },
]

// What the sidebar holds: logo, navigation, and the account button at the bottom.
// Used twice: in the fixed sidebar on wide screens and in the slide-in menu on phones.
export function SidebarContent() {
    return (
        <div className="flex h-full flex-col gap-1 px-3.5 py-5">
            <div className="px-2.5 pb-6">
                <Logo to="/dashboard" />
            </div>

            <nav aria-label="Main" className="flex flex-col gap-1">
                {LINKS.map((link) => (
                    <NavLink
                        key={link.to}
                        to={link.to}
                        className={({ isActive }) =>
                            `flex h-11 items-center gap-3 rounded-lg px-3 transition-colors ${
                                isActive ? 'bg-line font-semibold text-ink' : 'text-muted hover:bg-line/60 hover:text-ink'
                            }`
                        }
                    >
                        <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                            className="shrink-0"
                        >
                            <path d={link.icon} />
                        </svg>
                        {link.label}
                    </NavLink>
                ))}
            </nav>

            {/* Pushed to the bottom */}
            <div className="mt-auto pt-4">
                <AccountMenu />
            </div>
        </div>
    )
}

// The sidebar on wide screens (from 1024 px): always visible, stays in place while the page scrolls.
function Sidebar() {
    return (
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-line bg-surface-2 lg:block">
            <SidebarContent />
        </aside>
    )
}

export default Sidebar
