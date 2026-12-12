import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { deleteApplication, getApplication, getHistory } from '../api/applications'
import { toErrorResponse } from '../api/client'
import ChangeStatusDialog from '../components/ChangeStatusDialog'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import HistoryTimeline from '../components/HistoryTimeline'
import PdfPreview from '../components/PdfPreview'
import StatusBadge from '../components/StatusBadge'
import type { ApplicationDetail, ErrorResponse, HistoryEntry } from '../types/api'
import {
    EMPLOYMENT_TYPE_LABELS,
    formatDate,
    JOB_SOURCE_LABELS,
    STATUS_LABELS,
    WORK_MODE_LABELS,
} from '../utils/labels'

const backLink = (
    <Link to="/applications" className="inline-flex h-10 items-center self-start font-medium text-accent-text">
        ← All applications
    </Link>
)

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
            <div className="flex flex-col gap-6">
                {backLink}
                <EmptyState
                    title={notFound ? 'Application not found' : 'Something went wrong'}
                    action={
                        <Link
                            to="/applications"
                            className="inline-flex h-12 items-center rounded-full bg-button px-5 font-semibold text-on-button"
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

    return (
        <div className="flex flex-col gap-8">
            {backLink}

            {/* Header: company, job title, status and the three actions */}
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div className="flex min-w-0 flex-col gap-3">
                    <p className="text-sm font-semibold tracking-widest text-muted uppercase">
                        {application.companyName}
                    </p>
                    <h1 className="font-display text-[1.75rem] font-medium tracking-display break-words sm:text-[2rem]">
                        {application.jobTitle}
                    </h1>
                    <div>
                        <StatusBadge status={application.status} />
                    </div>
                </div>
                <div className="flex flex-wrap gap-3">
                    {!isFinished && (
                        <button
                            type="button"
                            onClick={() => setStatusOpen(true)}
                            className="h-12 rounded-full bg-button px-5 font-semibold text-on-button"
                        >
                            Change status
                        </button>
                    )}
                    <Link
                        to={`/applications/${application.id}/edit`}
                        className="inline-flex h-12 items-center rounded-full border border-line-strong px-5 font-medium"
                    >
                        Edit
                    </Link>
                    <button
                        type="button"
                        onClick={() => {
                            setDeleteError(null)
                            setDeleteOpen(true)
                        }}
                        className="h-12 rounded-full px-4 font-medium text-accent-text"
                    >
                        Delete
                    </button>
                </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
                {/* Left: the facts about the job */}
                <div className="flex flex-col gap-6">
                    <Card title="Details">
                        <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                            <Fact label="Location" value={application.location} />
                            <Fact label="Work mode" value={application.workMode && WORK_MODE_LABELS[application.workMode]} />
                            <Fact
                                label="Employment type"
                                value={application.employmentType && EMPLOYMENT_TYPE_LABELS[application.employmentType]}
                            />
                            <Fact label="Found via" value={application.jobSource && JOB_SOURCE_LABELS[application.jobSource]} />
                            <Fact
                                label="Date applied"
                                value={application.applicationDate && formatDate(application.applicationDate)}
                            />
                            <Fact
                                label="Job posting"
                                value={
                                    application.jobUrl && (
                                        <a
                                            href={application.jobUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="font-medium break-all text-accent-text underline underline-offset-4"
                                        >
                                            Open posting ↗
                                        </a>
                                    )
                                }
                            />
                        </dl>
                    </Card>

                    <Card title="Resume sent">
                        {application.resume ? (
                            <PdfPreview
                                resumeId={application.resume.resumeId}
                                versionId={application.resume.versionId}
                                filename={application.resume.originalFilename}
                                title={`${application.resume.resumeName} · v${application.resume.versionNumber}`}
                            />
                        ) : application.status === 'SAVED' ? (
                            <p className="text-muted">
                                No resume yet. You'll choose the one you send when you move this to Applied.
                            </p>
                        ) : (
                            <div className="flex flex-col items-start gap-3">
                                <p className="rounded-2xl bg-accent-soft px-4 py-3 font-medium text-accent-text">
                                    The resume version used for this application was deleted.
                                </p>
                                <Link
                                    to={`/applications/${application.id}/edit`}
                                    className="font-semibold text-accent-text hover:underline"
                                >
                                    Choose the one you sent →
                                </Link>
                            </div>
                        )}
                    </Card>

                    <Card title="Notes">
                        <LongText text={application.notes} empty="No notes yet. Add some with Edit." />
                    </Card>

                    <Card title="Job description">
                        <LongText text={application.jobDescription} empty="No job description saved." />
                    </Card>
                </div>

                {/* Right: the journey so far, drawn as a route */}
                <section className="flex flex-col gap-6 self-start rounded-card bg-block p-6 text-on-block sm:p-8">
                    <div className="flex flex-col gap-1">
                        <h2 className="font-display text-2xl font-medium">Journey</h2>
                        <p className="text-sm text-on-block-muted">Every status this application has passed through.</p>
                    </div>
                    <HistoryTimeline entries={history} />
                    {isFinished && (
                        <p className="rounded-2xl bg-on-block/10 px-4 py-3 text-sm">
                            This journey is complete: <strong>{STATUS_LABELS[application.status]}</strong> is a final
                            status, so it can't change any more.
                        </p>
                    )}
                </section>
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

function Card({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="flex flex-col gap-5 rounded-card bg-surface p-6 sm:p-8">
            <h2 className="font-display text-xl font-medium">{title}</h2>
            {children}
        </section>
    )
}

// One label/value pair. Empty values show a dash so the grid stays tidy.
function Fact({ label, value }: { label: string; value: ReactNode }) {
    return (
        <div className="flex min-w-0 flex-col gap-1">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="font-medium">{value || '—'}</dd>
        </div>
    )
}

// Keeps the user's line breaks (whitespace-pre-line).
function LongText({ text, empty }: { text: string | null; empty: string }) {
    return text ? (
        <p className="leading-relaxed break-words whitespace-pre-line">{text}</p>
    ) : (
        <p className="text-muted">{empty}</p>
    )
}

export default ApplicationDetails