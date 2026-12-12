import type { ComponentProps } from 'react'

// A dropdown with our own arrow, placed with the same spacing as the rest of the box.
function Select({ className = '', children, ...props }: ComponentProps<'select'>) {
    return (
        <div className="relative">
            <select
                {...props}
                className={`h-11 w-full appearance-none rounded-[0.625rem] border border-line-strong bg-surface pr-10 pl-3 text-[0.9375rem] font-normal text-ink outline-none focus:border-accent ${className}`}
            >
                {children}
            </select>
            <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted"
            >
                <path d="M6 9l6 6 6-6" />
            </svg>
        </div>
    )
}

export default Select