import type { ApplicationStatus } from '../types/api'
import { STATUS_LABELS } from '../utils/labels'

// The burnt-orange pop is kept for the statuses worth celebrating.
const HIGHLIGHT: ApplicationStatus[] = ['INTERVIEW', 'OFFER_RECEIVED', 'HIRED']
const CLOSED: ApplicationStatus[] = ['NOT_SELECTED', 'WITHDRAWN']

function StatusBadge({ status }: { status: ApplicationStatus }) {
    const style = HIGHLIGHT.includes(status)
        ? 'bg-accent-soft font-semibold text-accent-text'
        : CLOSED.includes(status)
            ? 'bg-surface-2 text-muted'
            : 'border border-line-strong'

    return (
        <span className={`inline-flex h-8 shrink-0 items-center rounded-full px-3.5 text-sm whitespace-nowrap ${style}`}>
      {STATUS_LABELS[status]}
    </span>
    )
}

export default StatusBadge