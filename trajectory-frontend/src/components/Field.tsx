import type { ReactNode } from 'react'

type FieldProps = {
    label: string
    error?: string
    children: ReactNode
}

// A label, the input inside it, and the error message underneath (if any).
function Field({ label, error, children }: FieldProps) {
    return (
        <label className="flex flex-col gap-2 text-sm font-medium">
            {label}
            {children}
            {error && <span className="text-sm font-medium text-accent-text">{error}</span>}
        </label>
    )
}

export const inputClass =
    'h-13 rounded-2xl border border-line-strong bg-surface px-4 text-base text-ink outline-none focus:border-accent aria-invalid:border-accent'

export default Field