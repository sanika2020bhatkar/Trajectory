import { useLayoutEffect } from 'react'
import type { RefObject } from 'react'
import gsap from 'gsap'

// True when the user asked their computer for less motion (an accessibility setting).
// Every animation in the app checks this and skips itself.
export function prefersReducedMotion(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// How long after opening a page we still wait for its real content to replace "Loading…".
const WAIT_FOR_CONTENT_MS = 5000

// Slides a page's sections up into place, one after another, each time `key` changes
// (the Layout passes the URL, so every page change replays it).
//
// Many pages first show a one-line "Loading…" message and swap in the real page when the
// data arrives. Animating the loading line would waste the effect, so a MutationObserver
// (a browser feature that reports changes to the page) waits for the real content.
export function usePageEnter(container: RefObject<HTMLElement | null>, key: string) {
    useLayoutEffect(() => {
        const main = container.current
        if (!main || prefersReducedMotion()) return

        const animations: gsap.core.Tween[] = []
        let animatedPage: Element | null = null

        function animate() {
            const page = main!.firstElementChild
            // Nothing new, or still the loading line (an element with no sections inside).
            if (!page || page === animatedPage || page.children.length === 0) return
            animatedPage = page
            animations.push(
                gsap.from(page.children, {
                    opacity: 0,
                    y: 14,
                    duration: 0.6,
                    ease: 'power3.out',
                    stagger: 0.06,
                    clearProps: 'opacity,transform', // leave no inline styles behind afterwards
                }),
            )
        }

        animate()
        const observer = new MutationObserver(animate)
        observer.observe(main, { childList: true })
        const stopWaiting = window.setTimeout(() => observer.disconnect(), WAIT_FOR_CONTENT_MS)

        return () => {
            observer.disconnect()
            window.clearTimeout(stopWaiting)
            animations.forEach((tween) => tween.progress(1).kill()) // finish instantly, then clean up
        }
    }, [container, key])
}
