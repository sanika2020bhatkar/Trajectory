import { useLayoutEffect, useRef } from 'react'
import { Navigate, NavLink, useParams } from 'react-router'
import gsap from 'gsap'
import { prefersReducedMotion } from '../../motion/usePageEnter'
import AppearanceTab from './AppearanceTab'
import ProfileTab from './ProfileTab'
import SecurityTab from './SecurityTab'

// The tabs. Each one has its own address (/settings/profile, /settings/security,
// /settings/appearance), so the browser's Back button and bookmarks work.
const TABS = [
    {
        id: 'profile',
        label: 'Profile',
        icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6',
        Panel: ProfileTab,
    },
    {
        id: 'security',
        label: 'Security',
        icon: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
        Panel: SecurityTab,
    },
    {
        id: 'appearance',
        label: 'Appearance',
        icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 3v18',
        Panel: AppearanceTab,
    },
]

// One page for everything about the account, replacing the old Profile and Security pages.
// On a laptop the tabs are a column on the left; on a phone they are a row across the top.
function Settings() {
    const { tab } = useParams()
    const current = TABS.find((item) => item.id === tab)
    const panelRef = useRef<HTMLDivElement>(null)
    const shownTab = useRef(tab)

    // When switching tabs, the new panel fades up (the page's own entrance covers the first show).
    useLayoutEffect(() => {
        if (shownTab.current === tab) return
        shownTab.current = tab
        if (!panelRef.current || prefersReducedMotion()) return
        const tween = gsap.fromTo(
            panelRef.current,
            { opacity: 0, y: 8 },
            { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out', clearProps: 'opacity,transform' },
        )
        return () => {
            tween.progress(1).kill()
        }
    }, [tab])

    // An unknown tab, like /settings/xyz, goes to Profile.
    if (!current) return <Navigate to="/settings/profile" replace />
    const { Panel } = current

    return (
        <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-1.5">
                <h1 className="font-display text-[2rem] font-medium tracking-display sm:text-[2.375rem]">Settings</h1>
                <p className="text-[0.9375rem] text-muted">Everything about your account in one place.</p>
            </div>

            <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-7">
                <nav aria-label="Settings sections" className="md:w-[13.75rem] md:shrink-0">
                    <ul className="flex gap-1 overflow-x-auto md:flex-col">
                        {TABS.map((item) => (
                            <li key={item.id} className="shrink-0">
                                <NavLink
                                    to={`/settings/${item.id}`}
                                    className={({ isActive }) =>
                                        `flex h-11 items-center gap-2.5 rounded-[0.625rem] px-3 text-sm transition-colors ${
                                            isActive ? 'bg-line font-semibold text-ink' : 'text-ink-soft hover:bg-line/60 hover:text-ink'
                                        }`
                                    }
                                >
                                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="hidden shrink-0 sm:block">
                                        <path d={item.icon} />
                                    </svg>
                                    {item.label}
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </nav>

                <div ref={panelRef} className="min-w-0 flex-1">
                    <Panel />
                </div>
            </div>
        </div>
    )
}

export default Settings
