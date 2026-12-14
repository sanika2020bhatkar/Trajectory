import { useState } from 'react'
import { Link } from 'react-router'
import { setFollowUp } from '../api/applications'
import { toErrorResponse } from '../api/client'
import type { ApplicationSummary } from '../types/api'
import { addDaysIso, daysFromToday, followUpText, plural } from '../utils/labels'
import NoResponseBadge from './NoResponseBadge'

type FollowUpsDueProps = {
    items: ApplicationSummary[] // up to 10, oldest date first (FR-DSH-07)
    total: number // how many are due in all
    onChanged: () => void // load the dashboard numbers again
}

const smallButton =
    'inline-flex h-9 items-center rounded-[0.625rem] px-3 text-[0.8125rem] font-semibold disabled:opacity-60'

// The dashboard's reminders: applications whose follow-up date has come (BR-22).
// "Done" clears the date, "Remind in a week" moves it to 7 days from today.
function FollowUpsDue({ items, total, onChanged }: FollowUpsDueProps) {
    // Items already handled disappear at once, before the new numbers arrive.
    const [handled, setHandled] = useState<number[]>([])
    const [busy, setBusy] = useState<number | null>(null)
    const [error, setError] = useState<string | null>(null)

    const visible = items.filter((item) => !handled.includes(item.id))
    // Handled items still in this (older) list aren't counted; once the new numbers arrive they're gone anyway.
    const remaining = total - (items.length - visible.length)
    if (visible.length === 0) return null

    const act = async (id: number, followUpDate: string | null) => {
        setBusy(id)
        setError(null)
        try {
            await setFollowUp(id, followUpDate)
            setHandled((current) => [...current, id])
            onChanged()
        } catch (err) {
            setError(toErrorResponse(err).message)
        } finally {
            setBusy(null)
        }
    }

    return (
        <section aria-labelledby="follow-ups-title" className="flex flex-col gap-3.5 rounded-panel border border-accent-line bg-surface p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="follow-ups-title" className="text-[1.0625rem] font-semibold">
                    Follow-ups due
                    <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 text-[0.75rem] text-accent-text">{remaining}</span>
                </h2>
                <span className="text-[0.8125rem] text-muted">Time to check back on these</span>
            </div>

            <ul className="flex flex-col">
                {visible.map((item) => {
                    const overdue = item.followUpDate !== null && daysFromToday(item.followUpDate) < 0
                    return (
                        <li
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line py-3 first:border-t-0 first:pt-0 last:pb-0"
                        >
                            <div className="flex min-w-0 flex-col gap-0.5">
                                <Link to={`/applications/${item.id}`} className="text-sm font-semibold break-words hover:underline">
                                    {item.jobTitle} at {item.companyName}
                                </Link>
                                <span className="flex flex-wrap items-center gap-2 text-[0.75rem]">
                                    {item.followUpDate && (
                                        <span className={overdue ? 'font-semibold text-accent-text' : 'text-ink-soft'}>
                                            {followUpText(item.followUpDate)}
                                        </span>
                                    )}
                                    {item.noResponse && <NoResponseBadge />}
                                </span>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    disabled={busy !== null}
                                    onClick={() => act(item.id, addDaysIso(7))}
                                    aria-label={`Remind me in a week about ${item.jobTitle} at ${item.companyName}`}
                                    className={`${smallButton} border border-line-strong bg-surface hover:bg-surface-2`}
                                >
                                    Remind in a week
                                </button>
                                <button
                                    type="button"
                                    disabled={busy !== null}
                                    onClick={() => act(item.id, null)}
                                    aria-label={`Done: ${item.jobTitle} at ${item.companyName}`}
                                    className={`${smallButton} bg-button text-on-button`}
                                >
                                    {busy === item.id ? 'Saving…' : 'Done'}
                                </button>
                            </div>
                        </li>
                    )
                })}
            </ul>

            {remaining > visible.length && (
                <p className="text-[0.8125rem] text-muted">
                    Showing the oldest {visible.length}. {plural(remaining - visible.length, 'more follow-up')} will show here
                    when you finish these.
                </p>
            )}
            {error && (
                <p role="alert" className="text-[0.8125rem] font-medium text-accent-text">
                    {error}
                </p>
            )}
        </section>
    )
}

export default FollowUpsDue
