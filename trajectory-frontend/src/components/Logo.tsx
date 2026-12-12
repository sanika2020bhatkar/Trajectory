import { Link } from 'react-router'

type LogoProps = {
    to: string
    // The sidebar uses a slightly smaller logo (28 px badge, 16 px text), as in the designs.
    small?: boolean
    // On the dark panel of the log in and register pages the badge is orange, as in the designs.
    onDark?: boolean
}

// The v1.2 logo from the designs: a dark rounded badge with a rising line, and the name in Inter.
function Logo({ to, small = false, onDark = false }: LogoProps) {
    return (
        <Link to={to} className="flex items-center gap-2.5">
            <span
                aria-hidden="true"
                className={`flex shrink-0 items-center justify-center ${
                    onDark ? 'bg-accent text-white' : 'bg-button text-on-button'
                } ${
                    small ? 'size-7 rounded-lg' : 'size-[1.875rem] rounded-[0.5625rem]'
                }`}
            >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 18 10 11l4 3 6-8" />
                    <path d="M15 6h5v5" />
                </svg>
            </span>
            <span className={`font-bold ${small ? 'text-base tracking-[-0.01em]' : 'text-[1.0625rem]'}`}>Trajectory</span>
        </Link>
    )
}

export default Logo
