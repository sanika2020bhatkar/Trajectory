import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import gsap from 'gsap'
import { deleteApplication, getApplication, getHistory, setFollowUp } from '../api/applications'
import { toErrorResponse } from '../api/client'
import Breadcrumb from '../components/Breadcrumb'
import ChangeStatusDialog from '../components/ChangeStatusDialog'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import { inputClass } from '../components/Field'
import HistoryTimeline from '../components/HistoryTimeline'
import NoResponseBadge from '../components/NoResponseBadge'
import PdfPreview from '../components/PdfPreview'
import { prefersReducedMotion } from '../motion/usePageEnter'
import type { ApplicationDetail, ApplicationStatus, ErrorResponse, HistoryEntry } from '../types/api'
import {
    addDaysIso,
    daysFromToday,
    EMPLOYMENT_TYPE_LABELS,
    followUpText,
    jobSourceText,
    STATUS_LABELS,
    WORK_MODE_LABELS,
} from '../utils/labels'
import { STATUS_STYLE } from '../utils/statusStyle'

// The main path of the progress bar (SRS 9.1). Not selected and Withdrawn are exits from it.
const PATH: ApplicationStatus[] = ['SAVED', 'APPLIED', 'IN_PROGRESS', 'INTERVIEW', 'OFFER_RECEIVED', 'HIRED']
const PATH_LABELS: Partial<Record<ApplicationStatus, string>> = { OFFER_RECEIVED: 'Offer' }

const card = 'rounded-panel border border-line bg-surface'
const outlineButton =
    'inline-flex h-11 items-center rounded-[0.625rem] border border-line-strong bg-surface px-4 text-sm font-semibold hover:bg-surface-2'

// "2026-11-20" -> "Fri, 20 Nov 2026". Built from the parts so the time zone can't shift the day.
function formatLongDate(isoDate: string): string {
    const [year, month, day] = isoDate.split('-').map(Number)
    return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    })
}

function ApplicationDetails() {
    const { id = '' } = useParams()
    const navigate = useNavigate()

    const [loaded, setLoaded] = useState<ApplicationDetail | null>(null)
    const [history, setHistory] = useState<HistoryEntry[]>([])
    // Remember which id an error or a loaded application belongs to, so opening
    // another application never shows the previous one's data or error.
    const [failed, setFailed] = useState<{ id: string; error: ErrorResponse } | null>(null)
    const application = loaded && String(loaded.id) === id ? loaded : null
    const loadError = failed?.id === id ? failed.error : null
    const [statusOpen, setStatusOpen] = useState(false)
    const [deleteOpen, setDeleteOpen] = useState(false)
    const [deleting, setDeleting] = useState(false)
    const [deleteError, setDeleteError] = useState<string | null>(null)

    // Load the application and its history together when the page opens.
    useEffect(() => {
        let ignore = false
        Promise.all([getApplication(id), getHistory(id)])
            .then(([detail, entries]) => {
                if (ignore) return
                setLoaded(detail)
                setHistory(entries)
            })
            .catch((err) => {
                if (!ignore) setFailed({ id, error: toErrorResponse(err) })
            })
        return () => {
            ignore = true
        }
    }, [id])

    // After a status change: show the new status at once, then fetch the new history entry.
    const handleStatusChanged = async (updated: ApplicationDetail) => {
        setLoaded(updated)
        setStatusOpen(false)
        try {
            setHistory(await getHistory(id))
        } catch {
            // The status is saved either way; the timeline catches up on the next visit.
        }
    }

    const handleDelete = async () => {
        setDeleting(true)
        setDeleteError(null)
        try {
            await deleteApplication(id)
            navigate('/applications', { replace: true })
        } catch (err) {
            setDeleteError(toErrorResponse(err).message)
            setDeleting(false)
        }
    }

    if (loadError) {
        // A bad id (like /applications/abc) is a 400, not a 404, but means the same thing here.
        const notFound = loadError.code === 'NOT_FOUND' || loadError.status === 400
        return (
            <div className="flex flex-col gap-[1.375rem]">
                <Breadcrumb trail={[{ label: 'Applications', to: '/applications' }]} />
                <EmptyState
                    title={notFound ? 'Application not found' : 'Something went wrong'}
                    action={
                        <Link
                            to="/applications"
                            className="inline-flex h-11 items-center rounded-[0.625rem] bg-button px-[1.125rem] text-sm font-semibold text-on-button"
                        >
                            Back to your applications
                        </Link>
                    }
                >
                    {notFound ? 'It may have been deleted, or the link is wrong.' : loadError.message}
                </EmptyState>
            </div>
        )
    }

    if (!application) {
        return <p className="py-16 text-center text-muted">Loading application…</p>
    }

    const isFinished = application.allowedNextStatuses.length === 0
    const style = STATUS_STYLE[application.status]
    const subtitle = [
        application.companyName,
        application.location,
        application.workMode && WORK_MODE_LABELS[application.workMode],
    ]
        .filter(Boolean)
        .join(' · ')

    return (
        <div className="flex flex-col gap-[1.375rem]">
            <Breadcrumb trail={[{ label: 'Applications', to: '/applications' }, { label: application.companyName }]} />

            {/* Header: company square, job title and the actions */}
            <header className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-4">
                    <span
                        aria-hidden="true"
                        className={`flex size-14 shrink-0 items-center justify-center rounded-panel text-[1.375rem] font-bold ${style.soft} ${style.ink}`}
                    >
                        {application.companyName.charAt(0).toUpperCase()}
                    </span>
                    <div className="flex min-w-0 flex-col gap-1">
                        <h1 className="font-display text-[1.75rem] font-medium tracking-display break-words sm:text-[2rem]">
                            {application.jobTitle}
                        </h1>
                        <span className="text-[0.9375rem] text-muted">{subtitle}</span>
                        {application.noResponse && (
                            <span className="flex flex-wrap items-center gap-2 pt-1 text-[0.8125rem] text-muted">
                                <NoResponseBadge />
                                No reply 3 weeks after applying. A good time to follow up.
                            </span>
                        )}
                    </div>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            setDeleteError(null)
                            setDeleteOpen(true)
                        }}
                        className="inline-flex h-11 items-center rounded-[0.625rem] px-3 text-sm font-semibold text-accent-text hover:bg-accent-soft"
                    >
                        Delete
                    </button>
                    <Link to={`/applications/${application.id}/edit`} className={outlineButton}>
                        Edit
                    </Link>
                    {!isFinished && (
                        <button
                            type="button"
                            onClick={() => setStatusOpen(true)}
                            aria-haspopup="dialog"
                            className="inline-flex h-11 items-center gap-2 rounded-[0.625rem] bg-button px-[1.125rem] text-sm font-semibold text-on-button"
                        >
                            Change status
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
                                <path d="m6 9 6 6 6-6" />
                            </svg>
                        </button>
                    )}
                </div>
            </header>

            <Progress status={application.status} history={history} />

            <div className="grid items-start gap-[1.125rem] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
                {/* Left: the facts, the history and the job description */}
                <div className="flex min-w-0 flex-col gap-[1.125rem]">
                    <section aria-label="Details" className={`${card} grid grid-cols-1 gap-[1.125rem] p-[1.375rem] sm:grid-cols-2`}>
                        <Fact label="Applied on">
                            {application.applicationDate && formatLongDate(application.applicationDate)}
                        </Fact>
                        <Fact label="Location">{application.location}</Fact>
                        <Fact label="Work mode">{application.workMode && WORK_MODE_LABELS[application.workMode]}</Fact>
                        <Fact label="Employment type">
                            {application.employmentType && EMPLOYMENT_TYPE_LABELS[application.employmentType]}
                        </Fact>
                        <Fact label="Found via">{jobSourceText(application.jobSource, application.jobSourceOther)}</Fact>
                        <Fact label="Job posting">
                            {application.jobUrl && (
                                <a href={application.jobUrl} target="_blank" rel="noreferrer" className="text-accent-text hover:underline">
                                    Open link ↗
                                </a>
                            )}
                        </Fact>
                        <div className="flex flex-col gap-1 sm:col-span-2">
                            <span className="text-[0.75rem] text-muted">Notes</span>
                            <LongText text={application.notes} empty="No notes yet. Add some with Edit." />
                        </div>
                    </section>

                    <section className={`${card} flex flex-col gap-4 p-[1.375rem]`}>
                        <h2 className="text-base font-semibold">History</h2>
                        <HistoryTimeline entries={history} />
                        {isFinished && (
                            <p className="rounded-[0.625rem] bg-surface-2 px-4 py-3 text-sm text-ink-soft">
                                This journey is complete: <strong className="text-ink">{STATUS_LABELS[application.status]}</strong>{' '}
                                is a final status, so it can't change any more.
                            </p>
                        )}
                    </section>

                    <section className={`${card} flex flex-col gap-3 p-[1.375rem]`}>
                        <h2 className="text-base font-semibold">Job description</h2>
                        <LongText text={application.jobDescription} empty="No job description saved." />
                    </section>
                </div>

                {/* Right: the follow-up, then the resume that was sent, with a preview */}
                <div className="flex min-w-0 flex-col gap-[1.125rem]">
                    <FollowUpCard application={application} closed={isFinished} onSaved={setLoaded} />
                    <section className={`${card} flex min-w-0 flex-col gap-3.5 p-[1.125rem]`}>
                        <h2 className="text-base font-semibold">Resume sent</h2>
                        {application.resume ? (
                            <PdfPreview
                                resumeId={application.resume.resumeId}
                                versionId={application.resume.versionId}
                                filename={application.resume.originalFilename}
                                title={`${application.resume.resumeName} · v${application.resume.versionNumber}`}
                            />
                        ) : application.status === 'SAVED' ? (
                            <p className="text-sm text-muted">
                                No resume yet. You'll choose the one you send when you move this to Applied.
                            </p>
                        ) : (
                            <div className="flex flex-col items-start gap-3">
                                <p className="rounded-[0.625rem] bg-accent-soft px-4 py-3 text-sm font-medium text-accent-text">
                                    The resume version used for this application was deleted.
                                </p>
                                <Link
                                    to={`/applications/${application.id}/edit`}
                                    className="text-sm font-semibold text-accent-text hover:underline"
                                >
                                    Choose the one you sent →
                                </Link>
                            </div>
                        )}
                    </section>
                </div>
            </div>

            <ChangeStatusDialog
                application={application}
                open={statusOpen}
                onClose={() => setStatusOpen(false)}
                onChanged={handleStatusChanged}
            />

            <ConfirmDialog
                open={deleteOpen}
                title="Delete this application?"
                confirmLabel={deleting ? 'Deleting…' : 'Delete'}
                busy={deleting}
                onConfirm={handleDelete}
                onCancel={() => setDeleteOpen(false)}
            >
                <p>
                    {application.jobTitle} at {application.companyName} and its whole history will be removed. This
                    can't be undone.
                </p>
                {deleteError && <p className="mt-3 font-medium text-accent-text">{deleteError}</p>}
            </ConfirmDialog>
        </div>
    )
}

// The progress bar: Saved → Hired, filled up to the current stage in the status's colour.
// For Not selected or Withdrawn it shows how far the application got, and where it ended.
function Progress({ status, history }: { status: ApplicationStatus; history: HistoryEntry[] }) {
    const trackRef = useRef<HTMLDivElement>(null)
    const exited = !PATH.includes(status)
    // Where it left the path: the status it moved to Not selected / Withdrawn from.
    const exitEntry = exited ? history.find((entry) => entry.toStatus === status) : undefined
    const reached = exited ? (exitEntry?.fromStatus ?? 'SAVED') : status
    const index = PATH.indexOf(reached)
    const fill = status === 'HIRED' ? 1 : (index + 0.5) / PATH.length
    const style = STATUS_STYLE[status]

    // The bar fills from the left when the page opens and when the status changes.
    useLayoutEffect(() => {
        if (!trackRef.current || prefersReducedMotion()) return
        const tween = gsap.from(trackRef.current, {
            scaleX: 0,
            transformOrigin: 'left',
            duration: 1,
            ease: 'power3.out',
            delay: 0.25,
            clearProps: 'transform',
        })
        return () => {
            tween.progress(1).kill()
        }
    }, [status])

    return (
        <section aria-label="Progress" className={`${card} flex flex-col gap-3.5 px-[1.375rem] py-5`}>
            <div className="relative h-1.5 rounded bg-line">
                <div ref={trackRef} className={`absolute inset-y-0 left-0 rounded ${style.dot}`} style={{ width: `${fill * 100}%` }} />
            </div>
            <ol className="grid grid-cols-3 gap-1.5 text-center text-[0.75rem] sm:grid-cols-6">
                {PATH.map((stage, i) => {
                    const label = PATH_LABELS[stage] ?? STATUS_LABELS[stage]
                    const isCurrent = !exited && stage === status
                    return (
                        <li
                            key={stage}
                            aria-current={isCurrent ? 'step' : undefined}
                            className={
                                isCurrent
                                    ? `rounded-full py-[0.1875rem] font-semibold ring-1 ring-current ${style.soft} ${style.ink}`
                                    : i <= index
                                      ? `py-[0.1875rem] font-semibold ${style.ink}`
                                      : 'py-[0.1875rem] text-muted'
                            }
                        >
                            {label}
                        </li>
                    )
                })}
            </ol>
            {exited && (
                <p className="text-[0.8125rem] text-ink-soft">
                    Ended as{' '}
                    <span className={`rounded-full px-2 py-0.5 font-semibold ${style.soft} ${style.ink}`}>{STATUS_LABELS[status]}</span>{' '}
                    after <strong className="font-semibold text-ink">{STATUS_LABELS[reached]}</strong>.
                </p>
            )}
        </section>
    )
}

// The follow-up date (FR-APP-14): set it with a quick choice or a date, change it, or mark it done.
function FollowUpCard({
    application,
    closed,
    onSaved,
}: {
    application: ApplicationDetail
    closed: boolean
    onSaved: (updated: ApplicationDetail) => void
}) {
    const [picking, setPicking] = useState(false)
    const [picked, setPicked] = useState('')
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const date = application.followUpDate

    const save = async (followUpDate: string | null) => {
        setSaving(true)
        setError(null)
        try {
            onSaved(await setFollowUp(application.id, followUpDate))
            setPicking(false)
        } catch (err) {
            setError(toErrorResponse(err).message)
        } finally {
            setSaving(false)
        }
    }

    const small = 'inline-flex h-9 items-center rounded-[0.625rem] px-3 text-[0.8125rem] font-semibold disabled:opacity-60'
    const outline = `${small} border border-line-strong bg-surface hover:bg-surface-2`
    const due = date !== null && !closed && daysFromToday(date) <= 0

    return (
        <section aria-labelledby="follow-up-title" className={`${card} flex flex-col gap-3 p-[1.125rem] ${due ? 'border-accent-line' : ''}`}>
            <h2 id="follow-up-title" className="text-base font-semibold">
                Follow-up
            </h2>

            {date ? (
                <p className="text-sm text-ink-soft">
                    Check back on <strong className="font-semibold text-ink">{formatLongDate(date)}</strong>
                    {!closed && (
                        <>
                            {' · '}
                            <span className={due ? 'font-semibold text-accent-text' : ''}>{followUpText(date)}</span>
                        </>
                    )}
                </p>
            ) : (
                <p className="text-sm text-muted">
                    {closed ? 'No follow-up set.' : "No follow-up set. Pick a day to check back if there's no reply."}
                </p>
            )}
            {closed && date && (
                <p className="text-[0.8125rem] text-muted">This application is closed, so it won't remind you.</p>
            )}

            {picking ? (
                <form
                    className="flex flex-wrap items-end gap-2"
                    onSubmit={(event) => {
                        event.preventDefault()
                        if (picked) save(picked)
                    }}
                >
                    <label className="flex flex-col gap-1.5 text-[0.8125rem] font-semibold">
                        Follow-up date
                        <input
                            type="date"
                            required
                            value={picked}
                            onChange={(event) => setPicked(event.target.value)}
                            className={inputClass}
                        />
                    </label>
                    <button type="submit" disabled={saving || !picked} className={`${small} h-11 bg-button text-on-button`}>
                        {saving ? 'Saving…' : 'Save'}
                    </button>
                    <button type="button" onClick={() => setPicking(false)} className={`${outline} h-11`}>
                        Cancel
                    </button>
                </form>
            ) : (
                <div className="flex flex-wrap gap-2">
                    {!date && !closed && (
                        <>
                            <button type="button" disabled={saving} onClick={() => save(addDaysIso(7))} className={outline}>
                                In a week
                            </button>
                            <button type="button" disabled={saving} onClick={() => save(addDaysIso(14))} className={outline}>
                                In 2 weeks
                            </button>
                        </>
                    )}
                    {!closed && (
                        <button
                            type="button"
                            disabled={saving}
                            onClick={() => {
                                setPicked(date ?? addDaysIso(7))
                                setPicking(true)
                            }}
                            className={outline}
                        >
                            {date ? 'Change date' : 'Pick a date'}
                        </button>
                    )}
                    {date && (
                        <button
                            type="button"
                            disabled={saving}
                            onClick={() => save(null)}
                            className={closed ? outline : `${small} bg-button text-on-button`}
                        >
                            {closed ? 'Remove' : 'Done'}
                        </button>
                    )}
                </div>
            )}
            {error && (
                <p role="alert" className="text-[0.8125rem] font-medium text-accent-text">
                    {error}
                </p>
            )}
        </section>
    )
}

// One label/value pair. Empty values show a dash so the grid stays tidy.
function Fact({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="flex min-w-0 flex-col gap-1">
            <span className="text-[0.75rem] text-muted">{label}</span>
            <span className="text-[0.9375rem] font-medium break-words">{children || '—'}</span>
        </div>
    )
}

// Keeps the user's line breaks (whitespace-pre-line).
function LongText({ text, empty }: { text: string | null; empty: string }) {
    return text ? (
        <p className="text-sm leading-[1.55] break-words whitespace-pre-line text-ink-soft">{text}</p>
    ) : (
        <p className="text-sm text-muted">{empty}</p>
    )
}

export default ApplicationDetails
