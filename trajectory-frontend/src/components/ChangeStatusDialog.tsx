import { useEffect, useRef, useState } from 'react'
import { changeStatus } from '../api/applications'
import { toErrorResponse } from '../api/client'
import { listResumes, suggestedVersionId } from '../api/resumes'
import type { ApplicationDetail, ApplicationStatus, Resume } from '../types/api'
import { STATUS_LABELS, todayIso } from '../utils/labels'
import { STATUS_STYLE } from '../utils/statusStyle'
import { inputClass } from './Field'
import ResumePicker from './ResumePicker'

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
    const [versionId, setVersionId] = useState<number | null>(null)
    const [resumes, setResumes] = useState<Resume[] | null>(null)
    const [resumeError, setResumeError] = useState<string | null>(null)
    const [autoVersionId, setAutoVersionId] = useState<number | null>(null)

    // Saved -> Applied is the one move that needs a date (BR-03) and a resume version (FR-RES-11).
    const needsDate = application.status === 'SAVED' && status === 'APPLIED'
    const needsResume = needsDate

    // Load the user's resumes the first time they're needed.
    useEffect(() => {
        if (!needsResume || resumes !== null) return
        listResumes()
            .then((data) => {
                setResumes(data)
                // Nothing chosen yet? Pre-select the obvious one, so usually it's just "Save".
                const suggestion = suggestedVersionId(data)
                setAutoVersionId(suggestion)
                setVersionId((current) => current ?? suggestion)
            })
            .catch((err) => setError(toErrorResponse(err).message))
    }, [needsResume, resumes])

    useEffect(() => {
        const dialog = dialogRef.current
        if (!dialog) return
        if (open && !dialog.open) {
            setStatus('')
            setNote('')
            setDate(application.applicationDate ?? todayIso())
            // A resume chosen while it was Saved wins; otherwise the suggestion (if the list is already loaded).
            const suggestion = resumes ? suggestedVersionId(resumes) : null
            setAutoVersionId(application.resume ? null : suggestion)
            setVersionId(application.resume?.versionId ?? suggestion)
            setError(null)
            setResumeError(null)
            dialog.showModal()
        }
        if (!open && dialog.open) dialog.close()
    }, [open, application.applicationDate, application.resume, resumes])

    const save = async () => {
        if (!status) {
            setError('Pick the new status.')
            return
        }
        if (needsDate && date > todayIso()) {
            setError("Application date can't be in the future.")
            return
        }
        if (needsResume && versionId === null) {
            setResumeError('Choose the resume version you sent for this application.')
            return
        }
        setSaving(true)
        setError(null)
        try {
            const updated = await changeStatus(String(application.id), {
                status,
                note: note.trim() || null,
                applicationDate: needsDate ? date || null : null,
                resumeVersionId: needsResume ? versionId : null,
            })
            onChanged(updated)
        } catch (err) {
            const apiError = toErrorResponse(err)
            const resumeProblem = apiError.fieldErrors.find((e) => e.field === 'resumeVersionId')
            if (resumeProblem) setResumeError(resumeProblem.message)
            else setError(apiError.message)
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
            className={`m-auto max-h-[92vh] overflow-y-auto rounded-panel border border-line bg-surface p-0 text-ink backdrop:bg-black/50 ${needsResume ? 'w-[min(92vw,38rem)]' : 'w-[min(92vw,32rem)]'}`}
        >
            <div className="flex flex-col gap-[1.125rem] p-6">
                <div className="flex flex-col gap-1">
                    <h2 className="font-display text-[1.375rem] font-medium tracking-display">Change status</h2>
                    <p className="text-[0.9375rem] text-muted">
                        Currently <strong className="text-ink">{STATUS_LABELS[application.status]}</strong>. Where has it moved?
                    </p>
                </div>

                <fieldset className="flex flex-col gap-2">
                    <legend className="mb-2 text-[0.8125rem] font-semibold">New status</legend>
                    {application.allowedNextStatuses.map((option) => (
                        <label
                            key={option}
                            className={`flex h-12 cursor-pointer items-center gap-3 rounded-[0.625rem] border px-4 text-[0.9375rem] font-medium ${
                                status === option ? 'border-accent bg-accent-soft' : 'border-line-strong hover:bg-surface-2'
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
                            <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${STATUS_STYLE[option].dot}`} />
                            {STATUS_LABELS[option]}
                        </label>
                    ))}
                </fieldset>

                {needsDate && (
                    <label className="flex flex-col gap-1.5 text-[0.8125rem] font-semibold">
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

                {needsResume && (
                    <div className="flex flex-col gap-3">
                        <div className="flex flex-col gap-1">
                            <span className="text-[0.8125rem] font-semibold">Resume sent *</span>
                            <span className="text-[0.8125rem] text-muted">The exact version is kept with this application.</span>
                        </div>
                        {resumes === null ? (
                            <p className="text-sm text-muted">Loading your resumes…</p>
                        ) : (
                            <ResumePicker
                                resumes={resumes}
                                versionId={versionId}
                                onChange={(id) => {
                                    setVersionId(id)
                                    setResumeError(null)
                                }}
                                onUploaded={(resume) =>
                                    setResumes((current) => [resume, ...(current ?? []).filter((r) => r.id !== resume.id)])
                                }
                                required
                                error={resumeError ?? undefined}
                                hint={!application.resume && versionId !== null && versionId === autoVersionId
                                    ? 'Pre-selected: the latest version of your most recently updated resume. Change it if you sent a different one.'
                                    : undefined}
                            />
                        )}
                    </div>
                )}

                <label className="flex flex-col gap-1.5 text-[0.8125rem] font-semibold">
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
                    <p role="alert" className="rounded-[0.625rem] bg-accent-soft px-4 py-3 text-sm font-medium text-accent-text">
                        {error}
                    </p>
                )}

                <div className="flex flex-wrap justify-end gap-3">
                    <button type="button" onClick={onClose} className="h-11 rounded-[0.625rem] border border-line-strong bg-surface px-4 text-sm font-semibold hover:bg-surface-2">
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={save}
                        disabled={saving}
                        className="h-11 rounded-[0.625rem] bg-button px-[1.125rem] text-sm font-semibold text-on-button disabled:opacity-60"
                    >
                        {saving ? 'Saving…' : 'Save status'}
                    </button>
                </div>
            </div>
        </dialog>
    )
}

export default ChangeStatusDialog