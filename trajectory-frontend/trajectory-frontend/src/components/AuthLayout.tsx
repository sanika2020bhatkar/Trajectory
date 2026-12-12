import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import gsap from 'gsap'
import { prefersReducedMotion } from '../motion/usePageEnter'
import Logo from './Logo'

type AuthLayoutProps = {
    story: string // the big line on the dark side, e.g. "Pick up your search right where you left it."
    children: ReactNode
}

// The split screen from the Login design: a dark side with a rising path, and the form on the light side.
// On a phone the dark side sits on top, shorter.
function AuthLayout({ story, children }: AuthLayoutProps) {
    const rootRef = useRef<HTMLDivElement>(null)

    // The path draws itself from the bottom left, the stops pop in, and the form slides up.
    useLayoutEffect(() => {
        const root = rootRef.current
        if (!root || prefersReducedMotion()) return
        const path = root.querySelector<SVGPathElement>('[data-path]')
        const length = path?.getTotalLength() ?? 0
        const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } })
        if (path) {
            timeline.fromTo(
                path,
                { strokeDasharray: length, strokeDashoffset: length },
                { strokeDashoffset: 0, duration: 2, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' },
                0.3,
            )
        }
        timeline.from(root.querySelectorAll('[data-stop]'), { scale: 0, transformOrigin: 'center', duration: 0.4, stagger: 0.45 }, 0.3)
        timeline.from(root.querySelectorAll('[data-form] > form > *'), { opacity: 0, y: 14, duration: 0.6, stagger: 0.06, clearProps: 'opacity,transform' }, 0)
        return () => {
            timeline.progress(1).kill()
        }
    }, [])

    return (
        <div ref={rootRef} className="flex min-h-screen flex-wrap bg-page text-ink">
            <section className="flex min-w-0 flex-[1_1_32.5rem] flex-col justify-between gap-10 bg-block p-[clamp(1.75rem,5vw,4rem)] text-on-block">
                <div className="self-start">
                    <Logo to="/" onDark />
                </div>

                <div className="flex flex-col gap-[1.625rem]">
                    <svg viewBox="0 0 520 160" className="h-auto w-full max-w-[32.5rem]" aria-hidden="true">
                        <path
                            data-path
                            d="M10 140 C 120 140, 140 70, 240 80 S 380 120, 420 60 S 490 20, 510 18"
                            fill="none"
                            className="stroke-accent"
                            strokeWidth="3"
                            strokeLinecap="round"
                        />
                        <circle data-stop cx="10" cy="140" r="7" className="fill-on-block" />
                        <circle data-stop cx="240" cy="80" r="7" className="fill-on-block-blue" />
                        <circle data-stop cx="420" cy="60" r="7" className="fill-on-block-violet" />
                        <circle data-stop cx="510" cy="18" r="10" className="fill-accent" />
                    </svg>
                    <p className="max-w-[32.5rem] font-display text-[clamp(2rem,3.6vw,2.875rem)] leading-[1.1] font-medium tracking-display">
                        {story}
                    </p>
                </div>

                <span className="text-[0.8125rem] text-on-block-muted">Trajectory · Built with Spring Boot and React</span>
            </section>

            <section data-form className="flex min-w-0 flex-[1_1_26.25rem] items-center justify-center p-[clamp(1.75rem,5vw,4rem)]">
                {children}
            </section>
        </div>
    )
}

export default AuthLayout
