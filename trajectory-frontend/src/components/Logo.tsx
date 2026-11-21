import { Link } from 'react-router'

type LogoProps = {
    to: string
}

function Logo({ to }: LogoProps) {
    return (
        <Link to={to} className="flex items-center gap-2.5">
            <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true">
                <path
                    d="M4 28 C 10 10, 22 6, 30 8"
                    className="stroke-muted"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeDasharray="2 5"
                />
                <circle cx="30" cy="8" r="4" className="fill-accent" />
            </svg>
            <span className="font-display text-2xl font-extrabold">trajectory</span>
        </Link>
    )
}

export default Logo