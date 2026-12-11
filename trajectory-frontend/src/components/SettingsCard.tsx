import type { ReactNode } from 'react'

// Building blocks shared by the Profile and Security pages.

export function Card({ title, description, children }: { title: string; description: string; children: ReactNode }) {
    return (
        <section className="flex flex-col gap-6 rounded-card bg-surface p-6 sm:p-8">
            <div className="flex flex-col gap-1">
                <h2 className="font-display text-2xl font-bold">{title}</h2>
                <p className="text-muted">{description}</p>
            </div>
            {children}
        </section>
    )
}

// A short "Saved" message that sits next to a button.
export function Notice({ children }: { children: ReactNode }) {
    return (
        <span role="status" className="text-sm font-medium text-ink">
            ✓ {children}
        </span>
    )
}

export function FormError({ message }: { message: string }) {
    return (
        <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 font-medium text-accent-text">
            {message}
        </p>
    )
}

export const saveButtonClass = 'h-12 rounded-full bg-button px-6 font-semibold text-on-button disabled:opacity-60'
