import { useEffect, useRef, useState } from 'react'
import { changeStatus } from '../api/applications'
import { toErrorResponse } from '../api/client'
import type { ApplicationDetail, ApplicationStatus } from '../types/api'
import { STATUS_LABELS, todayIso } from '../utils/labels'
import { inputClass } from './Field'

type ChangeStatusDialogProps = {
    application: ApplicationDetail
    open: boolean
    onClose: () => void
    onChanged: (updated: ApplicationDetail) => void
}

// Offers only the moves the rulebook allows (allowedNextStatuses from the API).
function ChangeStatusDialog({ application, open, onClose, onChanged }: ChangeStatusDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null)
    const [status, setStatus] = useState<ApplicationStatus | ''>('')
    const [note, setNote] = useState('')
    const [date, setDate] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [saving, setSaving] = useState(false)

    // Saved -> Applied is the one move that needs a date (BR-03).
    const needsDate = application.status === 'SAVED' && status === 'APPLIED'

    useEffect(() => {
        const dialog = dialogRef.current
        if (!dialog) return
        if (open && !dialog.open) {
            setStatus('')
            setNote('')
            setDate(application.applicationDate ?? todayIso())
            setError(null)
            dialog.showModal()
        }
        if (!open && dialog.open) dialog.close()
    }, [open, application.applicationDate])

    const save = async () => {
        if (!status) {
            setError('Pick the new status.')
            return
        }
        if (needsDate && date > todayIso()) {
            setError("Application date can't be in the future.")
            return
        }
        setSaving(true)
        setError(null)
        try {
            const updated = await changeStatus(String(application.id), {
                status,
                note: note.trim() || null,
                applicationDate: needsDate ? date || null : null,
            })
            onChanged(updated)
        } catch (err) {
            setError(toErrorResponse(err).message)
        } finally {
            setSaving(false)
        }
    }

    return (
        <dialog
            ref={dialogRef}
            onCancel={(event) => {
                event.preventDefault()
                onClose()
            }}
            className="m-auto w-[min(92vw,32rem)] rounded-card bg-surface p-0 text-ink backdrop:bg-black/50"
        >
            <div className="flex flex-col gap-5 p-7">
                <div className="flex flex-col gap-1">
                    <h2 className="font-display text-2xl font-bold">Change status</h2>
                    <p className="text-muted">
                        Currently <strong className="text-ink">{STATUS_LABELS[application.status]}</strong>. Where has it moved?
                    </p>
                </div>

                <fieldset className="flex flex-col gap-2">
                    <legend className="mb-2 text-sm font-medium">New status</legend>
                    {application.allowedNextStatuses.map((option) => (
                        <label
                            key={option}
                            className={`flex h-13 cursor-pointer items-center gap-3 rounded-2xl border px-4 font-medium ${
                                status === option ? 'border-accent bg-accent-soft' : 'border-line-strong'
                            }`}
                        >
                            <input
                                type="radio"
                                name="status"
                                value={option}
                                checked={status === option}
                                onChange={() => {
                                    setStatus(option)
                                    setError(null)
                                }}
                                className="size-4 accent-[var(--accent)]"
                            />
                            {STATUS_LABELS[option]}
                        </label>
                    ))}
                </fieldset>

                {needsDate && (
                    <label className="flex flex-col gap-2 text-sm font-medium">
                        Date applied
                        <input
                            type="date"
                            max={todayIso()}
                            value={date}
                            onChange={(event) => setDate(event.target.value)}
                            className={inputClass}
                        />
                    </label>
                )}

                <label className="flex flex-col gap-2 text-sm font-medium">
                    Note (optional)
                    <textarea
                        rows={3}
                        maxLength={500}
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        placeholder="e.g. HR call scheduled for Friday"
                        className={`${inputClass} h-auto py-3`}
                    />
                </label>

                {error && (
                    <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 font-medium text-accent-text">
                        {error}
                    </p>
                )}

                <div className="flex flex-wrap justify-end gap-3">
                    <button type="button" onClick={onClose} className="h-12 rounded-full border border-line-strong px-5 font-medium">
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={save}
                        disabled={saving}
                        className="h-12 rounded-full bg-button px-5 font-semibold text-on-button disabled:opacity-60"
                    >
                        {saving ? 'Saving…' : 'Save status'}
                    </button>
                </div>
            </div>
        </dialog>
    )
}

export default ChangeStatusDialog