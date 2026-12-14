import { useEffect, useLayoutEffect, useRef } from 'react'
import { Navigate, NavLink, useParams } from 'react-router'
import gsap from 'gsap'
import { prefersReducedMotion } from '../../motion/usePageEnter'
import CertificationsTab from './CertificationsTab'
import EducationTab from './EducationTab'
import ExperienceTab from './ExperienceTab'
import ProjectsTab from './ProjectsTab'
import QuickDetailsTab from './QuickDetailsTab'

// The tabs (FR-DET-01). Each has its own address (/details/quick, /details/certifications, ...),
// so Back and bookmarks work, just like the Settings page.
const TABS = [
    {
        id: 'quick',
        label: 'Quick details',
        icon: 'M4 6h16M4 12h10M4 18h13',
        Panel: QuickDetailsTab,
    },
    {
        id: 'certifications',
        label: 'Certifications',
        icon: 'M12 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM8.5 13.5 7 21l5-3 5 3-1.5-7.5',
        Panel: CertificationsTab,
    },
    {
        id: 'projects',
        label: 'Projects',
        icon: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
        Panel: ProjectsTab,
    },
    {
        id: 'experience',
        label: 'Experience',
        icon: 'M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2',
        Panel: ExperienceTab,
    },
    {
        id: 'education',
        label: 'Education',
        icon: 'M2 9l10-5 10 5-10 5zM6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5M22 9v5',
        Panel: EducationTab,
    },
]

// My Details: the user's own toolkit for filling job application forms (SRS 6.7).
// On a laptop the tabs are a column on the left; on a phone they are a row across the top.
function MyDetails() {
    const { tab } = useParams()
    const current = TABS.find((item) => item.id === tab)
    const panelRef = useRef<HTMLDivElement>(null)
    const tabListRef = useRef<HTMLUListElement>(null)
    const shownTab = useRef(tab)

    // On a phone the five tabs are a row that scrolls sideways. Bring the open tab into view,
    // so it's never hidden past the edge (e.g. after opening /details/education directly).
    useEffect(() => {
        const list = tabListRef.current
        const link = list?.querySelector<HTMLElement>('[aria-current="page"]')
        if (!list || !link || list.scrollWidth <= list.clientWidth) return
        list.scrollLeft = link.offsetLeft - (list.clientWidth - link.offsetWidth) / 2
    }, [tab])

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

    // An unknown tab, like /details/xyz, goes to Quick details.
    if (!current) return <Navigate to="/details/quick" replace />
    const { Panel } = current

    return (
        <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-1.5">
                <h1 className="font-display text-[2rem] font-medium tracking-display sm:text-[2.375rem]">My Details</h1>
                <p className="text-[0.9375rem] text-muted">
                    The things you type into every application form, ready to copy.
                </p>
            </div>

            <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-7">
                <nav aria-label="My Details sections" className="md:w-[13.75rem] md:shrink-0">
                    <ul ref={tabListRef} className="relative flex gap-1 overflow-x-auto md:flex-col">
                        {TABS.map((item) => (
                            <li key={item.id} className="shrink-0">
                                <NavLink
                                    to={`/details/${item.id}`}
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

export default MyDetails
