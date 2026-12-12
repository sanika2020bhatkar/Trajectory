import { useLayoutEffect } from 'react'
import type { RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { prefersReducedMotion } from './usePageEnter'

// ScrollTrigger is part of GSAP: it starts an animation when an element scrolls into view.
gsap.registerPlugin(ScrollTrigger)

// All the landing page's motion. The page marks elements with data attributes and this hook
// finds them inside `root`:
//   data-hero          hero text, slides in one after another when the page opens
//   data-preview       the app preview window: rises in, then floats gently
//   data-travel        the job card that moves from "Applied" to "Interview" and back, forever
//   data-travel-slot   the empty space in the "Interview" column it moves to
//   data-travel-glow   a purple layer inside the card that fades in while it is in "Interview"
//   data-route-reveal  the rectangle that uncovers the dotted route line, left to right
//   data-reveal        anything that should slide in when it scrolls into view
export function useLandingMotion(root: RefObject<HTMLElement | null>) {
    useLayoutEffect(() => {
        const element = root.current
        if (!element || prefersReducedMotion()) return

        const context = gsap.context(() => {
            // 1. Hero text and the preview window
            gsap.from('[data-hero]', { opacity: 0, y: 18, duration: 0.8, ease: 'power3.out', stagger: 0.1 })
            gsap.from('[data-preview]', { opacity: 0, y: 30, scale: 0.97, duration: 1, ease: 'power3.out', delay: 0.25 })
            gsap.to('[data-preview]', { y: -8, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.25 })

            // 2. The route line draws itself (the rectangle that uncovers it grows from 0 to full width)
            gsap.from('[data-route-reveal]', { attr: { width: 0 }, duration: 2.2, ease: 'power2.inOut', delay: 0.6 })

            // 3. Sections slide in as they scroll into view
            gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((target) => {
                gsap.from(target, {
                    opacity: 0,
                    y: 24,
                    duration: 0.8,
                    ease: 'power3.out',
                    scrollTrigger: { trigger: target, start: 'top 88%', once: true },
                })
            })

            // 4. The job card travels to the Interview column and back
            const card = element.querySelector<HTMLElement>('[data-travel]')
            const slot = element.querySelector<HTMLElement>('[data-travel-slot]')
            if (card && slot) {
                // How far right the card must move to sit in the slot, measured from where the card sits
                // without any movement (its current position minus how far GSAP has moved it). A function,
                // so it is measured again when the timeline is rebuilt after the window is resized.
                const distance = () =>
                    slot.getBoundingClientRect().left -
                    (card.getBoundingClientRect().left - Number(gsap.getProperty(card, 'x')))
                // The landing spot is as tall as the card (titles wrap on narrow screens, so it varies)
                const matchSlotHeight = () => gsap.set(slot, { height: card.offsetHeight })
                matchSlotHeight()

                const travel = gsap.timeline({ repeat: -1, repeatDelay: 1, delay: 1.6 })
                travel
                    .to(card, { x: distance, duration: 1, ease: 'power3.inOut' })
                    .to('[data-travel-glow]', { opacity: 1, duration: 0.4 }, '<0.6')
                    .to(card, { x: 0, duration: 1, ease: 'power3.inOut' }, '+=2')
                    .to('[data-travel-glow]', { opacity: 0, duration: 0.4 }, '<')

                const onResize = () => {
                    gsap.set(card, { x: 0 })
                    matchSlotHeight()
                    travel.invalidate().restart(true)
                }
                window.addEventListener('resize', onResize)
                // gsap.context runs this when the page closes
                return () => window.removeEventListener('resize', onResize)
            }
        }, element)

        // Undo everything (animations, scroll watchers, the resize listener) when the page closes
        return () => context.revert()
    }, [root])
}
