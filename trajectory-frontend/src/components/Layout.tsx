import { useLayoutEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router'
import { usePageEnter } from '../motion/usePageEnter'
import MobileNav from './MobileNav'
import Sidebar from './Sidebar'

// The frame around every page after login: the sidebar on the left (wide screens) or a top bar
// with a slide-in menu (phones and small windows), and the page itself on the right.
function Layout() {
    const location = useLocation()
    const mainRef = useRef<HTMLElement>(null)
    // Which page we are on. The Settings tabs count as one page, so switching tabs
    // doesn't jump to the top or replay the whole page's entrance.
    const pageKey = location.pathname.startsWith('/settings/') ? '/settings' : location.pathname

    // Every new page starts at the top. React Router keeps the old scroll position otherwise,
    // so a long page scrolled halfway down would open the next page halfway down too.
    // "instant" overrides the smooth scrolling set in index.css.
    useLayoutEffect(() => {
        window.scrollTo({ top: 0, behavior: 'instant' })
    }, [pageKey])

    // Sections of each page slide in when it opens.
    usePageEnter(mainRef, pageKey)

    return (
        <div className="flex min-h-screen bg-page text-ink">
            <Sidebar />

            <div className="min-w-0 flex-1">
                <MobileNav />
                <main ref={mainRef} className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-12">
                    <Outlet />
                </main>
            </div>
        </div>
    )
}

export default Layout
