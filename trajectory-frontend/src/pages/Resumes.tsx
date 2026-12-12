import { useEffect, useRef, useState } from 'react'
import { toErrorResponse } from '../api/client'
import { deleteResume, deleteResumeVersion, listResumes, MAX_RESUMES, MAX_VERSIONS, renameResume } from '../api/resumes'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import { inputClass } from '../components/Field'
import PdfPreview from '../components/PdfPreview'
import UploadResumeDialog from '../components/UploadResumeDialog'
import type { UploadMode } from '../components/UploadResumeDialog'
import type { Resume, ResumeVersion } from '../types/api'
import { formatBytes, formatShortDate, plural } from '../utils/labels'

type Selection = { resumeId: number; versionId: number }

type PendingDelete =
    | { kind: 'resume'; resume: Resume }
    | { kind: 'version'; resume: Resume; version: ResumeVersion }

const card = 'rounded-panel bg-surface'
const primaryButton =
    'inline-flex h-11 items-center gap-2 rounded-[0.625rem] bg-button px-[1.125rem] text-sm font-semibold text-on-button disabled:opacity-50'
const secondaryButton =
    'inline-flex h-10 items-center rounded-[0.625rem] border border-line-strong bg-surface px-4 text-sm font-semibold hover:bg-surface-2 disabled:opacity-50'

// Each resume gets its own colour for its icon, picked from its id so it never changes.
// Full class names on purpose: Tailwind only finds classes written out in full.
const ICON_COLOURS = [
    'bg-accent-soft text-accent-text',
    'bg-violet-soft text-violet-ink',
    'bg-blue-soft text-blue-ink',
    'bg-green-soft text-green-ink',
    'bg-amber-soft text-amber-ink',
]

function timesUsed(resume: Resume): number {
    return resume.versions.reduce((sum, v) => sum + v.applicationCount, 0)
}

function UploadIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" className="size-4">
            <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
        </svg>
    )
}

function Resumes() {
    const [resumes, setResumes] = useState<Resume[] | null>(null)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [selected, setSelected] = useState<Selection | null>(null)
    const [uploadMode, setUploadMode] = useState<UploadMode | null>(null)
    const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null)
    const [deleting, setDeleting] = useState(false)
    const [actionError, setActionError] = useState<string | null>(null)
    const previewRef = useRef<HTMLElement>(null)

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
            // If the preview showed something that no longer exists, show the same resume's
            // newest version, or else the first resume.
            const stillThere = data.some((r) => r.versions.some((v) => v.id === selected?.versionId))
            if (!stillThere) {
                const next = data.find((r) => r.id === selected?.resumeId) ?? data[0]
                setSelected(next?.versions[0] ? { resumeId: next.id, versionId: next.versions[0].id } : null)
            }
            setPendingDelete(null)
        } catch (err) {
            setActionError(toErrorResponse(err).message)
        } finally {
            setDeleting(false)
        }
    }

    const selectVersion = (resume: Resume, version: ResumeVersion, scroll: boolean) => {
        setSelected({ resumeId: resume.id, versionId: version.id })
        // On narrow screens the preview sits below the list, so bring it into view.
        if (scroll && window.matchMedia('(max-width: 1023px)').matches) {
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
        <div className="flex flex-col gap-[1.375rem]">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-col gap-1.5">
                    <h1 className="font-display text-[2rem] font-medium tracking-display sm:text-[2.25rem]">Resumes</h1>
                    <p className="text-[0.9375rem] text-muted">
                        {atLimit
                            ? `${MAX_RESUMES} of ${MAX_RESUMES} resumes · delete one to add another`
                            : `${resumes.length} of ${MAX_RESUMES} resumes · PDF, up to 2 MB`}
                    </p>
                </div>
                {resumes.length > 0 && (
                    <button type="button" onClick={() => setUploadMode({ kind: 'create' })} disabled={atLimit} className={primaryButton}>
                        <UploadIcon />
                        Upload resume
                    </button>
                )}
            </header>

            {actionError && (
                <p role="alert" className="rounded-[0.625rem] bg-accent-soft px-4 py-3 text-sm font-medium text-accent-text">
                    {actionError}
                </p>
            )}

            {resumes.length === 0 ? (
                <EmptyState
                    title="No resumes yet"
                    action={
                        <button type="button" onClick={() => setUploadMode({ kind: 'create' })} className={primaryButton}>
                            <UploadIcon />
                            Upload your first resume
                        </button>
                    }
                >
                    Upload a PDF, for example a "Tech Resume". When you update it, add a new version and the old
                    ones stay safe.
                </EmptyState>
            ) : (
                <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
                    <ul className="flex min-w-0 flex-col gap-3">
                        {resumes.map((resume) => (
                            <ResumeCard
                                key={resume.id}
                                resume={resume}
                                open={resume.id === selected?.resumeId}
                                selectedVersionId={selected?.versionId ?? null}
                                onOpen={() => selectVersion(resume, resume.versions[0], false)}
                                onSelect={(version) => selectVersion(resume, version, true)}
                                onNewVersion={() => setUploadMode({ kind: 'version', resume })}
                                onRenamed={upsert}
                                onDeleteResume={() => setPendingDelete({ kind: 'resume', resume })}
                                onDeleteVersion={(version) => setPendingDelete({ kind: 'version', resume, version })}
                            />
                        ))}
                    </ul>

                    <section
                        ref={previewRef}
                        aria-label="Resume preview"
                        className={`${card} min-w-0 scroll-mt-6 border border-line p-[1.125rem] lg:sticky lg:top-6`}
                    >
                        {selectedResume && selectedVersion ? (
                            <PdfPreview
                                resumeId={selectedResume.id}
                                versionId={selectedVersion.id}
                                filename={selectedVersion.originalFilename}
                                title={`${selectedResume.name} · v${selectedVersion.versionNumber}`}
                            />
                        ) : (
                            <p className="py-16 text-center text-sm text-muted">Choose a resume to preview it here.</p>
                        )}
                    </section>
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
    open: boolean
    selectedVersionId: number | null
    onOpen: () => void
    onSelect: (version: ResumeVersion) => void
    onNewVersion: () => void
    onRenamed: (resume: Resume) => void
    onDeleteResume: () => void
    onDeleteVersion: (version: ResumeVersion) => void
}

// One resume. Closed: a single row you click to open it. Open (the one being previewed):
// an orange border, its versions, "Upload new version", and a ⋯ menu with Rename and Delete.
function ResumeCard({
    resume,
    open,
    selectedVersionId,
    onOpen,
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
    const summary = `${plural(resume.versions.length, 'version')} · ${
        timesUsed(resume) > 0 ? `used for ${plural(timesUsed(resume), 'application')}` : 'not used yet'
    }`

    const icon = (
        <span
            aria-hidden="true"
            className={`flex size-10 shrink-0 items-center justify-center rounded-[0.625rem] ${ICON_COLOURS[resume.id % ICON_COLOURS.length]}`}
        >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true" className="size-5">
                <path d="M6 2h9l5 5v15H6ZM14 2v6h6" />
            </svg>
        </span>
    )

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

    if (!open) {
        return (
            <li>
                <button
                    type="button"
                    onClick={onOpen}
                    aria-expanded={false}
                    className={`${card} flex w-full items-center gap-3 border border-line p-[1.125rem] text-left transition-[translate,box-shadow] hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0`}
                >
                    {icon}
                    <span className="flex min-w-0 flex-col">
                        <span className="text-base font-semibold break-words">{resume.name}</span>
                        <span className="text-[0.8125rem] text-muted">{summary}</span>
                    </span>
                </button>
            </li>
        )
    }

    return (
        <li className={`${card} flex flex-col gap-3.5 border-2 border-accent p-[1.0625rem]`}>
            {renaming ? (
                <form
                    className="flex flex-col gap-2"
                    onSubmit={(event) => {
                        event.preventDefault()
                        void saveName()
                    }}
                >
                    <label className="flex flex-col gap-1.5 text-[0.8125rem] font-semibold">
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
                    {renameError && <span className="text-[0.8125rem] font-medium text-accent-text">{renameError}</span>}
                    <div className="flex gap-2">
                        <button
                            type="submit"
                            disabled={savingName}
                            className="h-10 rounded-[0.625rem] bg-button px-4 text-sm font-semibold text-on-button disabled:opacity-60"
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
                <div className="flex items-center gap-3">
                    {icon}
                    <div className="flex min-w-0 grow flex-col">
                        <h2 className="text-base font-semibold break-words">{resume.name}</h2>
                        <span className="text-[0.8125rem] text-muted">{summary}</span>
                    </div>
                    <MoreMenu
                        label={`More actions for ${resume.name}`}
                        onRename={() => {
                            setDraftName(resume.name)
                            setRenaming(true)
                        }}
                        onDelete={onDeleteResume}
                    />
                </div>
            )}

            <ul className="flex flex-col gap-0.5 border-t border-line pt-1.5" aria-label={`Versions of ${resume.name}`}>
                {resume.versions.map((version, index) => {
                    const isSelected = version.id === selectedVersionId
                    return (
                        <li
                            key={version.id}
                            className={`flex items-center gap-1 rounded-lg pr-1 ${isSelected ? 'bg-surface-2' : 'hover:bg-surface-2'}`}
                        >
                            <button
                                type="button"
                                onClick={() => onSelect(version)}
                                aria-pressed={isSelected}
                                className="flex min-w-0 grow items-center gap-2.5 py-2 pl-1 text-left"
                            >
                                <span className="w-7 shrink-0 text-[0.8125rem] font-bold">v{version.versionNumber}</span>
                                <span className="flex min-w-0 grow flex-col">
                                    <span className="truncate text-[0.8125rem]">{version.originalFilename}</span>
                                    <span className="truncate text-[0.75rem] text-muted">
                                        {formatBytes(version.sizeBytes)} · {formatShortDate(version.uploadedAt)}
                                    </span>
                                </span>
                                {index === 0 && (
                                    <span className="shrink-0 rounded-full bg-green-soft px-2 py-0.5 text-[0.6875rem] font-semibold text-green-ink">
                                        Latest
                                    </span>
                                )}
                                <span className="shrink-0 text-[0.75rem] text-muted">{version.applicationCount} used</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => onDeleteVersion(version)}
                                aria-label={`Delete version ${version.versionNumber}`}
                                title="Delete this version"
                                className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-accent-soft hover:text-accent-text"
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
                                    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3" />
                                </svg>
                            </button>
                        </li>
                    )
                })}
            </ul>

            {versionLimit ? (
                <span className="text-[0.8125rem] text-muted">10 versions is the limit. Delete an old one first.</span>
            ) : (
                <button
                    type="button"
                    onClick={onNewVersion}
                    className="self-start text-[0.8125rem] font-semibold text-accent-text hover:underline"
                >
                    + Upload new version
                </button>
            )}
        </li>
    )
}

// The ⋯ button and its small menu. Closes on Escape, on a click outside, or after a choice.
function MoreMenu({ label, onRename, onDelete }: { label: string; onRename: () => void; onDelete: () => void }) {
    const [open, setOpen] = useState(false)
    const wrapperRef = useRef<HTMLDivElement>(null)
    const buttonRef = useRef<HTMLButtonElement>(null)

    useEffect(() => {
        if (!open) return
        const onPointerDown = (event: PointerEvent) => {
            if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false)
        }
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false)
                buttonRef.current?.focus()
            }
        }
        document.addEventListener('pointerdown', onPointerDown)
        document.addEventListener('keydown', onKeyDown)
        return () => {
            document.removeEventListener('pointerdown', onPointerDown)
            document.removeEventListener('keydown', onKeyDown)
        }
    }, [open])

    const choose = (action: () => void) => {
        setOpen(false)
        action()
    }

    const item = 'flex h-10 w-full items-center rounded-lg px-3 text-left text-sm font-medium hover:bg-surface-2'

    return (
        <div ref={wrapperRef} className="relative shrink-0">
            <button
                ref={buttonRef}
                type="button"
                onClick={() => setOpen((value) => !value)}
                aria-label={label}
                aria-haspopup="menu"
                aria-expanded={open}
                className="flex size-10 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink"
            >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-[1.125rem]">
                    <circle cx="5" cy="12" r="1.8" />
                    <circle cx="12" cy="12" r="1.8" />
                    <circle cx="19" cy="12" r="1.8" />
                </svg>
            </button>
            {open && (
                <div
                    role="menu"
                    className="absolute top-full right-0 z-20 mt-1 flex w-44 flex-col rounded-[0.625rem] border border-line bg-surface p-1 shadow-lg"
                >
                    <button type="button" role="menuitem" autoFocus onClick={() => choose(onRename)} className={item}>
                        Rename
                    </button>
                    <button type="button" role="menuitem" onClick={() => choose(onDelete)} className={`${item} text-accent-text`}>
                        Delete resume
                    </button>
                </div>
            )}
        </div>
    )
}

export default Resumes
