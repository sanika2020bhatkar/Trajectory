import type { ReactNode } from 'react'

// Building blocks shared by the tabs of the Settings page.

// A white card with a title and a one-line description.
export function Card({ title, description, children }: { title: string; description: string; children: ReactNode }) {
    return (
        <section className="flex flex-col gap-5 rounded-card border border-line bg-surface p-5 sm:p-6">
            <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold">{title}</h2>
                <p className="text-sm text-muted">{description}</p>
            </div>
            {children}
        </section>
    )
}

// A short "Saved" message that sits next to a button.
export function Notice({ children }: { children: ReactNode }) {
    return (
        <span role="status" className="text-sm font-medium text-green-ink">
            ✓ {children}
        </span>
    )
}

export function FormError({ message }: { message: string }) {
    return (
        <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 font-medium text-accent-text">
            {message}
        </p>
    )
}

export const saveButtonClass =
    'h-11 rounded-xl bg-button px-5 font-semibold text-on-button transition-opacity hover:opacity-90 disabled:opacity-60'
