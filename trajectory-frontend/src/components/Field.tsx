import type { ReactNode } from 'react'

type FieldProps = {
    label: string
    error?: string
    // Something small shown next to the label, like the "Auto-filled" mark.
    mark?: ReactNode
    children: ReactNode
}

// A label, the input inside it, and the error message underneath (if any).
function Field({ label, error, mark, children }: FieldProps) {
    return (
        <label className="flex flex-col gap-1.5 text-[0.8125rem] font-semibold">
            <span className="flex flex-wrap items-center gap-2">
                {label}
                {mark}
            </span>
            {children}
            {error && <span className="text-[0.8125rem] font-medium text-accent-text">{error}</span>}
        </label>
    )
}

export const inputClass =
    'h-11 rounded-[0.625rem] border border-line-strong bg-surface px-3 text-[0.9375rem] font-normal text-ink outline-none focus:border-accent aria-invalid:border-accent'

export default Field
