import type { HistoryEntry } from '../types/api'
import { STATUS_LABELS } from '../utils/labels'
import { STATUS_STYLE } from '../utils/statusStyle'

// "2026-12-11T13:10:00Z" -> "Fri, 11 Dec · 6:40 pm" in the viewer's own time zone
// (the year is added when it isn't this year). Built from parts so the comma is always there.
function formatWhen(isoTimestamp: string): string {
    const date = new Date(isoTimestamp)
    const weekday = date.toLocaleDateString('en-GB', { weekday: 'short' })
    const month = date.toLocaleDateString('en-GB', { month: 'short' })
    const year = date.getFullYear() !== new Date().getFullYear() ? ` ${date.getFullYear()}` : ''
    const time = date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
    return `${weekday}, ${date.getDate()} ${month}${year} · ${time}`
}

// The application's history, newest first: a line with a dot in each status's colour.
function HistoryTimeline({ entries }: { entries: HistoryEntry[] }) {
    const newestFirst = [...entries].reverse()
    return (
        <ol className="ml-[0.3125rem] flex flex-col border-l-2 border-line">
            {newestFirst.map((entry) => (
                <li key={entry.id} className="-ml-[0.4375rem] flex gap-3.5 pb-4 last:pb-0">
                    <span
                        aria-hidden="true"
                        className={`mt-[0.1875rem] size-3 shrink-0 rounded-full border-2 border-surface ${STATUS_STYLE[entry.toStatus].dot}`}
                    />
                    <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-sm">
                            {entry.fromStatus ? 'Moved to ' : 'Added as '}
                            <strong className="font-semibold">{STATUS_LABELS[entry.toStatus]}</strong>
                        </span>
                        <span className="text-[0.75rem] text-muted">{formatWhen(entry.changedAt)}</span>
                        {entry.note && <span className="mt-0.5 text-sm break-words text-ink-soft">“{entry.note}”</span>}
                    </div>
                </li>
            ))}
        </ol>
    )
}

export default HistoryTimeline
