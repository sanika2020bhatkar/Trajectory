import type { ApplicationStatus } from '../types/api'
import { STATUS_LABELS } from '../utils/labels'
import { STATUS_STYLE } from '../utils/statusStyle'

// A small pill with a coloured dot, in the status's own colours (from the designs).
function StatusBadge({ status }: { status: ApplicationStatus }) {
    const style = STATUS_STYLE[status]
    return (
        <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.75rem] font-semibold whitespace-nowrap ${style.soft} ${style.ink}`}
        >
            <span aria-hidden="true" className={`size-1.5 rounded-full ${style.dot}`} />
            {STATUS_LABELS[status]}
        </span>
    )
}

export default StatusBadge
