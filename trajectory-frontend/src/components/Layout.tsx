import { useLayoutEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router'
import { useLiveSummaryLoader } from '../hooks/useLiveSummary'
import { usePageEnter } from '../motion/usePageEnter'
import MobileNav from './MobileNav'
import Sidebar from './Sidebar'

// The frame around every page after login: the sidebar on the left (wide screens) or a top bar
// with a slide-in menu (phones and small windows), and the page itself on the right.
function Layout() {
    const location = useLocation()
    const mainRef = useRef<HTMLElement>(null)
    // Which page we are on. The tabs of Settings and My Details count as one page each, so
    // switching tabs doesn't jump to the top or replay the whole page's entrance.
    const pageKey = location.pathname.startsWith('/settings/')
        ? '/settings'
        : location.pathname.startsWith('/details/')
          ? '/details'
          : location.pathname

    // Every new page starts at the top. React Router keeps the old scroll position otherwise,
    // so a long page scrolled halfway down would open the next page halfway down too.
    // "instant" overrides the smooth scrolling set in index.css.
    useLayoutEffect(() => {
        window.scrollTo({ top: 0, behavior: 'instant' })
    }, [pageKey])

    // Sections of each page slide in when it opens.
    usePageEnter(mainRef, pageKey)

    // The counts in the sidebar and on the pages, refreshed on every page change.
    const live = useLiveSummaryLoader(location.pathname)

    return (
        <div className="flex min-h-screen bg-page text-ink">
            <Sidebar live={live} />

            <div className="min-w-0 flex-1">
                <MobileNav live={live} />
                <main ref={mainRef} className="mx-auto w-full max-w-[120rem] px-[clamp(1rem,4vw,3.5rem)] pt-9 pb-14">
                    {/* Pages read the counts with useLiveSummary() */}
                    <Outlet context={live} />
                </main>
            </div>
        </div>
    )
}

export default Layout
