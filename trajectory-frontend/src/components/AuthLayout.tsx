import type { ReactNode } from 'react'
import Logo from './Logo'

type AuthLayoutProps = {
    children: ReactNode
}

// The split screen from the design canvas: a black story side with the flight path,
// and the form on the beige side.
function AuthLayout({ children }: AuthLayoutProps) {
    return (
        <div className="flex min-h-screen flex-wrap bg-page text-ink">
            <section className="flex min-w-0 flex-[1_1_30rem] flex-col justify-between gap-10 bg-block p-8 text-on-block sm:p-12">
                <div className="text-on-block">
                    <Logo to="/" onDark />
                </div>

                <svg viewBox="0 0 600 360" className="w-full max-w-xl" role="img" aria-label="A dotted flight path rising through six stops, from Saved to Hired">
                    <path d="M20 330 C 160 320, 260 250, 330 170 S 470 40, 580 30" className="stroke-on-block-muted" strokeWidth="3" strokeLinecap="round" strokeDasharray="3 12" fill="none" />
                    <path d="M20 330 C 160 320, 260 250, 330 170" className="stroke-accent" strokeWidth="3" strokeLinecap="round" fill="none" />
                    <circle cx="20" cy="330" r="8" className="fill-accent" />
                    <circle cx="150" cy="318" r="8" className="fill-accent" />
                    <circle cx="255" cy="258" r="8" className="fill-accent" />
                    <circle cx="330" cy="170" r="14" className="fill-accent" />
                    <circle cx="330" cy="170" r="28" fill="none" className="stroke-accent" strokeOpacity="0.35" strokeWidth="2" />
                    <circle cx="455" cy="62" r="8" className="fill-block stroke-on-block-muted" strokeWidth="3" />
                    <circle cx="580" cy="30" r="8" className="fill-block stroke-on-block-muted" strokeWidth="3" />
                </svg>

                <h1 className="max-w-lg font-display text-[clamp(2rem,3.6vw,2.875rem)] font-medium leading-[1.1] tracking-display">
                    Every application is a step on your <span className="text-accent">trajectory</span>.
                </h1>
            </section>

            <section className="flex min-w-0 flex-[1_1_26.25rem] items-center justify-center px-6 py-12">
                <div className="w-full max-w-md">{children}</div>
            </section>
        </div>
    )
}

export default AuthLayout