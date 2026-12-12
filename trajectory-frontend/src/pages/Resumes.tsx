import { useEffect, useRef, useState } from 'react'
import { toErrorResponse } from '../api/client'
import { deleteResume, deleteResumeVersion, listResumes, MAX_RESUMES, MAX_VERSIONS, renameResume } from '../api/resumes'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import { inputClass } from '../components/Field'
import PageHeader from '../components/PageHeader'
import PdfPreview from '../components/PdfPreview'
import UploadResumeDialog from '../components/UploadResumeDialog'
import type { UploadMode } from '../components/UploadResumeDialog'
import type { Resume, ResumeVersion } from '../types/api'
import { formatBytes, formatShortDate, plural } from '../utils/labels'

type Selection = { resumeId: number; versionId: number }

type PendingDelete =
    | { kind: 'resume'; resume: Resume }
    | { kind: 'version'; resume: Resume; version: ResumeVersion }

const secondaryButton =
    'inline-flex h-10 items-center rounded-full border border-line-strong px-4 text-sm font-medium hover:bg-surface-2 disabled:opacity-50'

function Resumes() {
    const [resumes, setResumes] = useState<Resume[] | null>(null)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [selected, setSelected] = useState<Selection | null>(null)
    const [uploadMode, setUploadMode] = useState<UploadMode | null>(null)
    const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null)
    const [deleting, setDeleting] = useState(false)
    const [actionError, setActionError] = useState<string | null>(null)
    const previewRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        let ignore = false
        listResumes()
            .then((data) => {
                if (ignore) return
                setResumes(data)
                // Start by previewing the newest version of the first resume.
                if (data[0]?.versions[0]) {
                    setSelected({ resumeId: data[0].id, versionId: data[0].versions[0].id })
                }
            })
            .catch((err) => {
                if (!ignore) setLoadError(toErrorResponse(err).message)
            })
        return () => {
            ignore = true
        }
    }, [])

    const reload = async () => {
        const data = await listResumes()
        setResumes(data)
        return data
    }

    // Put an updated resume back in the list (or add it at the top if it's new).
    const upsert = (resume: Resume) => {
        setResumes((current) => {
            const others = (current ?? []).filter((r) => r.id !== resume.id)
            return [resume, ...others]
        })
    }

    const handleUploaded = (resume: Resume) => {
        upsert(resume)
        setUploadMode(null)
        setSelected({ resumeId: resume.id, versionId: resume.versions[0].id })
    }

    const handleDelete = async () => {
        if (!pendingDelete) return
        setDeleting(true)
        setActionError(null)
        try {
            if (pendingDelete.kind === 'resume') {
                await deleteResume(pendingDelete.resume.id)
            } else {
                await deleteResumeVersion(pendingDelete.resume.id, pendingDelete.version.id)
            }
            const data = await reload()
            // If the preview showed something that no longer exists, show the first resume instead.
            const stillThere = data.some((r) => r.versions.some((v) => v.id === selected?.versionId))
            if (!stillThere) {
                setSelected(data[0]?.versions[0] ? { resumeId: data[0].id, versionId: data[0].versions[0].id } : null)
            }
            setPendingDelete(null)
        } catch (err) {
            setActionError(toErrorResponse(err).message)
        } finally {
            setDeleting(false)
        }
    }

    const selectVersion = (resume: Resume, version: ResumeVersion) => {
        setSelected({ resumeId: resume.id, versionId: version.id })
        // On narrow screens the preview sits below the list, so bring it into view.
        if (window.matchMedia('(max-width: 1023px)').matches) {
            previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
    }

    if (loadError) {
        return <EmptyState title="Couldn't load your resumes">{loadError}</EmptyState>
    }
    if (!resumes) {
        return <p className="py-16 text-center text-muted">Loading your resumes…</p>
    }

    const atLimit = resumes.length >= MAX_RESUMES
    const selectedResume = resumes.find((r) => r.id === selected?.resumeId)
    const selectedVersion = selectedResume?.versions.find((v) => v.id === selected?.versionId)

    return (
        <div className="flex flex-col gap-8">
            <div className="flex flex-wrap items-end justify-between gap-6">
                <PageHeader eyebrow="Resumes" title="Your resumes">
                    Keep every version, and link the exact one you sent to each application.
                </PageHeader>
                <div className="flex flex-col items-start gap-2 sm:items-end">
                    <button
                        type="button"
                        onClick={() => setUploadMode({ kind: 'create' })}
                        disabled={atLimit}
                        className="inline-flex h-13 items-center rounded-full bg-button px-6 font-semibold text-on-button disabled:opacity-50"
                    >
                        + New resume
                    </button>
                    <span className="text-sm text-muted">
                        {atLimit ? 'You have 10 resumes. Delete one to add another.' : `${resumes.length} of ${MAX_RESUMES} resumes`}
                    </span>
                </div>
            </div>

            {actionError && (
                <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 font-medium text-accent-text">
                    {actionError}
                </p>
            )}

            {resumes.length === 0 ? (
                <EmptyState
                    title="No resumes yet"
                    action={
                        <button
                            type="button"
                            onClick={() => setUploadMode({ kind: 'create' })}
                            className="inline-flex h-12 items-center rounded-full bg-button px-6 font-semibold text-on-button"
                        >
                            + Upload your first resume
                        </button>
                    }
                >
                    Upload a PDF, for example a "Tech Resume". When you update it, add a new version and the old
                    ones stay safe.
                </EmptyState>
            ) : (
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
                    <ul className="flex flex-col gap-5">
                        {resumes.map((resume) => (
                            <ResumeCard
                                key={resume.id}
                                resume={resume}
                                selectedVersionId={selected?.versionId ?? null}
                                onSelect={(version) => selectVersion(resume, version)}
                                onNewVersion={() => setUploadMode({ kind: 'version', resume })}
                                onRenamed={upsert}
                                onDeleteResume={() => setPendingDelete({ kind: 'resume', resume })}
                                onDeleteVersion={(version) => setPendingDelete({ kind: 'version', resume, version })}
                            />
                        ))}
                    </ul>

                    <div ref={previewRef} className="scroll-mt-6 rounded-card bg-surface p-5 sm:p-6 lg:sticky lg:top-6">
                        {selectedResume && selectedVersion ? (
                            <PdfPreview
                                resumeId={selectedResume.id}
                                versionId={selectedVersion.id}
                                filename={selectedVersion.originalFilename}
                                title={`${selectedResume.name} · v${selectedVersion.versionNumber}`}
                            />
                        ) : (
                            <p className="py-16 text-center text-muted">Choose a version to preview it here.</p>
                        )}
                    </div>
                </div>
            )}

            {uploadMode && (
                <UploadResumeDialog
                    open
                    mode={uploadMode}
                    onClose={() => setUploadMode(null)}
                    onUploaded={handleUploaded}
                />
            )}

            <ConfirmDialog
                open={pendingDelete !== null}
                title={pendingDelete?.kind === 'resume' ? `Delete ${pendingDelete.resume.name}?` : 'Delete this version?'}
                confirmLabel={deleting ? 'Deleting…' : 'Delete'}
                busy={deleting}
                onConfirm={handleDelete}
                onCancel={() => setPendingDelete(null)}
            >
                {pendingDelete && <DeleteMessage pending={pendingDelete} />}
            </ConfirmDialog>
        </div>
    )
}

// What will happen, in plain words, including which applications are affected (FR-RES-07, BR-14).
function DeleteMessage({ pending }: { pending: PendingDelete }) {
    if (pending.kind === 'resume') {
        const used = pending.resume.versions.reduce((sum, v) => sum + v.applicationCount, 0)
        return (
            <div className="flex flex-col gap-2">
                <p>
                    All {plural(pending.resume.versions.length, 'version')} will be deleted. This can't be undone.
                </p>
                {used > 0 && (
                    <p>
                        <strong className="text-ink">{plural(used, 'application')}</strong> used this resume. They keep
                        all their details and will show "Resume deleted".
                    </p>
                )}
            </div>
        )
    }

    const { resume, version } = pending
    const isOnly = resume.versions.length === 1
    return (
        <div className="flex flex-col gap-2">
            <p>
                <strong className="text-ink">
                    {resume.name} v{version.versionNumber}
                </strong>{' '}
                ({version.originalFilename}) will be deleted. This can't be undone.
            </p>
            {isOnly && <p>It's the only version, so the whole resume will be deleted.</p>}
            {version.applicationCount > 0 && (
                <p>
                    <strong className="text-ink">{plural(version.applicationCount, 'application')}</strong> used this
                    version. They keep all their details and will show "Resume deleted".
                </p>
            )}
        </div>
    )
}

type ResumeCardProps = {
    resume: Resume
    selectedVersionId: number | null
    onSelect: (version: ResumeVersion) => void
    onNewVersion: () => void
    onRenamed: (resume: Resume) => void
    onDeleteResume: () => void
    onDeleteVersion: (version: ResumeVersion) => void
}

function ResumeCard({
    resume,
    selectedVersionId,
    onSelect,
    onNewVersion,
    onRenamed,
    onDeleteResume,
    onDeleteVersion,
}: ResumeCardProps) {
    const [renaming, setRenaming] = useState(false)
    const [draftName, setDraftName] = useState(resume.name)
    const [renameError, setRenameError] = useState<string | null>(null)
    const [savingName, setSavingName] = useState(false)

    const versionLimit = resume.versions.length >= MAX_VERSIONS

    const saveName = async () => {
        const name = draftName.trim()
        if (!name) {
            setRenameError('Resume name is required.')
            return
        }
        setSavingName(true)
        try {
            onRenamed(await renameResume(resume.id, name))
            setRenaming(false)
        } catch (err) {
            const apiError = toErrorResponse(err)
            setRenameError(apiError.fieldErrors[0]?.message ?? apiError.message)
        } finally {
            setSavingName(false)
        }
    }

    return (
        <li className="flex flex-col gap-4 rounded-card bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                {renaming ? (
                    <form
                        className="flex w-full flex-col gap-2"
                        onSubmit={(event) => {
                            event.preventDefault()
                            void saveName()
                        }}
                    >
                        <label className="flex flex-col gap-2 text-sm font-medium">
                            Resume name
                            <input
                                autoFocus
                                value={draftName}
                                maxLength={100}
                                onChange={(event) => {
                                    setDraftName(event.target.value)
                                    setRenameError(null)
                                }}
                                aria-invalid={renameError ? true : undefined}
                                className={inputClass}
                            />
                        </label>
                        {renameError && <span className="text-sm font-medium text-accent-text">{renameError}</span>}
                        <div className="flex gap-2">
                            <button
                                type="submit"
                                disabled={savingName}
                                className="h-10 rounded-full bg-button px-4 text-sm font-semibold text-on-button disabled:opacity-60"
                            >
                                {savingName ? 'Saving…' : 'Save'}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setRenaming(false)
                                    setDraftName(resume.name)
                                    setRenameError(null)
                                }}
                                className={secondaryButton}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                ) : (
                    <>
                        <div className="flex min-w-0 flex-col gap-1">
                            <h2 className="font-display text-xl font-medium break-words">{resume.name}</h2>
                            <p className="text-sm text-muted">
                                {plural(resume.versions.length, 'version')} · created {formatShortDate(resume.createdAt)}
                            </p>
                        </div>
                        <div className="flex gap-1">
                            <button
                                type="button"
                                onClick={() => {
                                    setDraftName(resume.name)
                                    setRenaming(true)
                                }}
                                className="h-9 rounded-full px-3 text-sm font-medium text-muted hover:bg-surface-2 hover:text-ink"
                            >
                                Rename
                            </button>
                            <button
                                type="button"
                                onClick={onDeleteResume}
                                className="h-9 rounded-full px-3 text-sm font-medium text-accent-text hover:bg-accent-soft"
                            >
                                Delete
                            </button>
                        </div>
                    </>
                )}
            </div>

            <ul className="flex flex-col gap-2" aria-label={`Versions of ${resume.name}`}>
                {resume.versions.map((version, index) => {
                    const isSelected = version.id === selectedVersionId
                    return (
                        <li
                            key={version.id}
                            className={`flex items-center gap-3 rounded-2xl border p-3 transition-colors ${
                                isSelected ? 'border-accent bg-accent-soft' : 'border-line hover:bg-surface-2'
                            }`}
                        >
                            <button
                                type="button"
                                onClick={() => onSelect(version)}
                                aria-pressed={isSelected}
                                className="flex min-w-0 grow items-center gap-3 text-left text-ink"
                            >
                                <span
                                    className={`flex h-9 min-w-11 shrink-0 items-center justify-center rounded-xl px-2 font-display font-medium ${
                                        index === 0 ? 'bg-accent text-on-button' : 'bg-surface-2'
                                    }`}
                                >
                                    v{version.versionNumber}
                                </span>
                                <span className="flex min-w-0 flex-col">
                                    <span className="flex items-center gap-2">
                                        <span className="truncate font-semibold">{version.originalFilename}</span>
                                        {index === 0 && (
                                            <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-text">
                                                Latest
                                            </span>
                                        )}
                                    </span>
                                    <span className="truncate text-sm text-muted">
                                        {formatBytes(version.sizeBytes)} · {formatShortDate(version.uploadedAt)} ·{' '}
                                        {version.applicationCount > 0
                                            ? `used for ${plural(version.applicationCount, 'application')}`
                                            : 'not used yet'}
                                    </span>
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => onDeleteVersion(version)}
                                aria-label={`Delete version ${version.versionNumber}`}
                                title="Delete this version"
                                className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-accent-soft hover:text-accent-text"
                            >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3" />
                                </svg>
                            </button>
                        </li>
                    )
                })}
            </ul>

            <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={onNewVersion} disabled={versionLimit} className={secondaryButton}>
                    + Upload new version
                </button>
                {versionLimit && <span className="text-sm text-muted">10 versions is the limit. Delete an old one first.</span>}
            </div>
        </li>
    )
}

export default Resumes
