import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import gsap from 'gsap'
import type { LiveSummary } from '../hooks/useLiveSummary'
import { prefersReducedMotion } from '../motion/usePageEnter'
import Logo from './Logo'
import { SidebarContent } from './Sidebar'

// On narrow screens (below 1024 px) the sidebar is hidden. Instead there is a top bar with a
// menu button that slides the same sidebar in from the left.
//
// The slide-in menu is a native <dialog> opened with showModal(). The browser then handles the
// hard parts for us: it keeps keyboard focus inside the menu, closes it on Esc, and makes the
// page behind it unclickable. GSAP adds the slide and the fade.
function MobileNav({ live }: { live: LiveSummary }) {
    const [open, setOpen] = useState(false)
    const dialogRef = useRef<HTMLDialogElement>(null)
    const panelRef = useRef<HTMLDivElement>(null)
    const shadeRef = useRef<HTMLDivElement>(null)
    const buttonRef = useRef<HTMLButtonElement>(null)
    const location = useLocation()

    // Open: show the dialog, then slide the panel in.
    useEffect(() => {
        const dialog = dialogRef.current
        const panel = panelRef.current
        if (!open || !dialog || !panel || dialog.open) return
        dialog.showModal()
        if (!prefersReducedMotion()) {
            gsap.fromTo(panel, { x: '-100%' }, { x: 0, duration: 0.4, ease: 'power3.out' })
            gsap.fromTo(shadeRef.current, { opacity: 0 }, { opacity: 1, duration: 0.3 })
        }
    }, [open])

    // Close: slide the panel out, then really close the dialog and give focus back to the button.
    const close = () => {
        const dialog = dialogRef.current
        const panel = panelRef.current
        if (!dialog?.open || !panel) return
        const finish = () => {
            dialog.close()
            buttonRef.current?.focus()
        }
        if (prefersReducedMotion()) {
            finish()
            return
        }
        gsap.to(shadeRef.current, { opacity: 0, duration: 0.25 })
        gsap.to(panel, { x: '-100%', duration: 0.3, ease: 'power3.in', onComplete: finish })
    }

    // Going anywhere (a link in the menu, or a search) closes the menu straight away:
    // the new page is already sliding in, so the menu doesn't need its own animation.
    // (Closing fires the dialog's "close" event, which sets `open` back to false below.)
    useEffect(() => {
        if (dialogRef.current?.open) dialogRef.current.close()
    }, [location.key])

    return (
        <>
            <header className="sticky top-0 z-30 flex h-[3.75rem] items-center gap-3 border-b border-line bg-page/90 px-3 backdrop-blur lg:hidden">
                <button
                    ref={buttonRef}
                    type="button"
                    onClick={() => setOpen(true)}
                    aria-label="Open menu"
                    aria-expanded={open}
                    className="flex size-11 items-center justify-center rounded-[0.625rem] hover:bg-surface-2"
                >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <path d="M4 7h16M4 12h16M4 17h16" />
                    </svg>
                </button>
                <Logo to="/dashboard" small />
                <Link
                    to="/applications/new"
                    aria-label="Add application"
                    className="ml-auto flex size-11 items-center justify-center rounded-[0.625rem] bg-button text-on-button"
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                        <path d="M12 5v14M5 12h14" />
                    </svg>
                </Link>
            </header>

            <dialog
                ref={dialogRef}
                aria-label="Menu"
                onClose={() => setOpen(false)}
                // Esc: the browser would close instantly; we close with the slide instead.
                onCancel={(event) => {
                    event.preventDefault()
                    close()
                }}
                className="m-0 h-dvh max-h-none w-dvw max-w-none bg-transparent p-0 backdrop:bg-transparent lg:hidden"
            >
                {/* The dark shade behind the panel; clicking it closes the menu */}
                <div ref={shadeRef} aria-hidden="true" onClick={close} className="absolute inset-0 bg-black/40" />
                <div ref={panelRef} className="relative h-full w-72 max-w-[85vw] border-r border-line bg-surface-2 text-ink shadow-2xl">
                    <button
                        type="button"
                        onClick={close}
                        aria-label="Close menu"
                        className="absolute top-4 right-3 flex size-11 items-center justify-center rounded-[0.625rem] text-muted hover:bg-line hover:text-ink"
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                            <path d="M6 6l12 12M18 6 6 18" />
                        </svg>
                    </button>
                    <SidebarContent live={live} />
                </div>
            </dialog>
        </>
    )
}

export default MobileNav
