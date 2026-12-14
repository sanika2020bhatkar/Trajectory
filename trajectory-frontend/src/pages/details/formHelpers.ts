import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import type { ErrorResponse } from '../../types/api'
import { currentMonthIso } from '../../utils/labels'

// Form helpers shared by the My Details tabs.

// Puts the backend's field errors (api-design.md 2.4) under the matching boxes of a form.
// Returns false when none of them belong to the form, so the caller shows the general message.
export function applyFieldErrors<T extends FieldValues>(
    apiError: ErrorResponse,
    setError: UseFormSetError<T>,
    fields: readonly Path<T>[],
): boolean {
    let shown = false
    for (const fieldError of apiError.fieldErrors) {
        const field = fields.find((name) => name === fieldError.field)
        if (field) {
            setError(field, { message: fieldError.message })
            shown = true
        }
    }
    return shown
}

// An empty box means "not given", which the API expects as null.
export function blankToNull(value: string | null | undefined): string | null {
    const trimmed = value?.trim() ?? ''
    return trimmed === '' ? null : trimmed
}

// Client-side month checks, matching the backend (SRS 6.7.1, BR-21).
export function checkMonth(value: string, label: string, required: boolean): true | string {
    if (!value) return required ? `${label} is required.` : true
    if (!/^\d{4}-\d{2}$/.test(value)) return `Choose both the month and the year for ${label.toLowerCase()}.`
    if (value > currentMonthIso()) return `${label} can't be in the future.`
    return true
}
