import type { ReactNode } from 'react'

type EmptyStateProps = {
    title: string
    children?: ReactNode
    action?: ReactNode
}

function EmptyState({ title, children, action }: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center gap-4 rounded-panel border border-line bg-surface px-6 py-14 text-center">
            <svg width="72" height="40" viewBox="0 0 72 40" fill="none" aria-hidden="true">
                <path d="M4 36 C 20 34, 34 22, 44 14 S 60 4, 68 4" className="stroke-line-strong" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="2 7" />
                <circle cx="4" cy="36" r="4" className="fill-accent" />
            </svg>
            <h2 className="font-display text-[1.375rem] font-medium tracking-display">{title}</h2>
            {children && <p className="max-w-md text-[0.9375rem] text-muted">{children}</p>}
            {action}
        </div>
    )
}

export default EmptyState