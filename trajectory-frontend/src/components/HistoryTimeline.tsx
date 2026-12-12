import type { HistoryEntry } from '../types/api'
import { formatDateTime, STATUS_LABELS } from '../utils/labels'

// The application's journey, oldest first, drawn like stops on a route.
function HistoryTimeline({ entries }: { entries: HistoryEntry[] }) {
    return (
        <ol className="flex flex-col">
            {entries.map((entry, index) => {
                const isLatest = index === entries.length - 1
                return (
                    <li key={entry.id} className="relative flex gap-4 pb-6 last:pb-0">
                        {!isLatest && (
                            <span aria-hidden="true" className="absolute top-6 bottom-0 left-[0.6875rem] w-0.5 bg-on-block-muted/40" />
                        )}
                        <span
                            aria-hidden="true"
                            className={`relative mt-0.5 size-6 shrink-0 rounded-full ${
                                isLatest ? 'bg-accent ring-[0.375rem] ring-accent/25' : 'border-[0.1875rem] border-accent bg-block'
                            }`}
                        />
                        <div className="flex min-w-0 flex-col gap-1">
                            <p className="font-semibold">
                                {entry.fromStatus
                                    ? `${STATUS_LABELS[entry.fromStatus]} → ${STATUS_LABELS[entry.toStatus]}`
                                    : `Added as ${STATUS_LABELS[entry.toStatus]}`}
                            </p>
                            <p className="text-sm text-on-block-muted">{formatDateTime(entry.changedAt)}</p>
                            {entry.note && <p className="mt-1 text-on-block">“{entry.note}”</p>}
                        </div>
                    </li>
                )
            })}
        </ol>
    )
}

export default HistoryTimeline