import { useEffect, useRef, useState } from 'react'
import type { DragEvent } from 'react'
import { addResumeVersion, createResume, MAX_RESUME_BYTES } from '../api/resumes'
import { toErrorResponse } from '../api/client'
import type { Resume } from '../types/api'
import { formatBytes } from '../utils/labels'
import { inputClass } from './Field'

export type UploadMode = { kind: 'create' } | { kind: 'version'; resume: Resume }

type UploadResumeDialogProps = {
    open: boolean
    mode: UploadMode
    onClose: () => void
    onUploaded: (resume: Resume) => void
}

// Quick checks in the browser, so the user doesn't wait for an upload that will be refused.
// The backend checks again (BR-11), including the file's real content.
function checkFile(file: File): string | null {
    const looksLikePdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    if (!looksLikePdf) return 'Only PDF files are accepted.'
    if (file.size > MAX_RESUME_BYTES) return 'The file is larger than 2 MB. Try exporting or compressing it.'
    if (file.size === 0) return 'This file is empty.'
    return null
}

// One dialog for both "New resume" (name + first PDF) and "Upload new version" (PDF only).
function UploadResumeDialog({ open, mode, onClose, onUploaded }: UploadResumeDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)
    const [name, setName] = useState('')
    const [file, setFile] = useState<File | null>(null)
    const [nameError, setNameError] = useState<string | null>(null)
    const [fileError, setFileError] = useState<string | null>(null)
    const [formError, setFormError] = useState<string | null>(null)
    const [dragging, setDragging] = useState(false)
    const [saving, setSaving] = useState(false)

    const isCreate = mode.kind === 'create'

    useEffect(() => {
        const dialog = dialogRef.current
        if (!dialog) return
        if (open && !dialog.open) {
            setName('')
            setFile(null)
            setNameError(null)
            setFileError(null)
            setFormError(null)
            dialog.showModal()
        }
        if (!open && dialog.open) dialog.close()
    }, [open])

    const pickFile = (picked: File | undefined) => {
        if (!picked) return
        setFile(picked)
        setFileError(checkFile(picked))
        setFormError(null)
    }

    const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
        event.preventDefault()
        setDragging(false)
        pickFile(event.dataTransfer.files[0])
    }

    const save = async () => {
        const trimmed = name.trim()
        const nameProblem = isCreate && !trimmed ? 'Give this resume a name, e.g. "Tech Resume".' : null
        const fileProblem = file ? checkFile(file) : 'Choose a PDF file.'
        setNameError(nameProblem)
        setFileError(fileProblem)
        if (nameProblem || fileProblem || !file) return

        setSaving(true)
        setFormError(null)
        try {
            const resume = mode.kind === 'create'
                ? await createResume(trimmed, file)
                : await addResumeVersion(mode.resume.id, file)
            onUploaded(resume)
        } catch (err) {
            const apiError = toErrorResponse(err)
            if (apiError.code === 'FILE_TOO_LARGE' || apiError.code === 'UNSUPPORTED_FILE_TYPE') {
                setFileError(apiError.message)
            } else if (apiError.code === 'VALIDATION_FAILED') {
                for (const fieldError of apiError.fieldErrors) {
                    if (fieldError.field === 'name') setNameError(fieldError.message)
                    if (fieldError.field === 'file') setFileError(fieldError.message)
                }
            } else {
                setFormError(apiError.message)
            }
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
            className="m-auto w-[min(92vw,32rem)] rounded-panel border border-line bg-surface p-0 text-ink backdrop:bg-black/50"
        >
            <div className="flex flex-col gap-[1.125rem] p-6">
                <div className="flex flex-col gap-1">
                    <h2 className="font-display text-[1.375rem] font-medium tracking-display">
                        {isCreate ? 'New resume' : `New version of ${mode.resume.name}`}
                    </h2>
                    <p className="text-[0.9375rem] text-muted">
                        {isCreate
                            ? 'Name it after the kind of role it targets. You can add newer versions later.'
                            : 'Older versions are kept, so applications still show the one you sent.'}
                    </p>
                </div>

                {formError && (
                    <p role="alert" className="rounded-[0.625rem] bg-accent-soft px-4 py-3 text-sm font-medium text-accent-text">
                        {formError}
                    </p>
                )}

                {isCreate && (
                    <label className="flex flex-col gap-1.5 text-[0.8125rem] font-semibold">
                        Resume name
                        <input
                            value={name}
                            maxLength={100}
                            onChange={(event) => {
                                setName(event.target.value)
                                setNameError(null)
                            }}
                            placeholder="e.g. Tech Resume"
                            aria-invalid={nameError ? true : undefined}
                            className={inputClass}
                        />
                        {nameError && <span className="text-sm font-medium text-accent-text">{nameError}</span>}
                    </label>
                )}

                <div className="flex flex-col gap-1.5 text-[0.8125rem] font-semibold">
                    <span>{isCreate ? 'PDF file (version 1)' : 'PDF file'}</span>
                    <label
                        onDragOver={(event) => {
                            event.preventDefault()
                            setDragging(true)
                        }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={handleDrop}
                        className={`flex cursor-pointer flex-col items-center gap-2 rounded-[0.625rem] border-2 border-dashed px-5 py-7 text-sm text-center transition-colors ${
                            dragging ? 'border-accent bg-accent-soft' : fileError ? 'border-accent' : 'border-line-strong hover:bg-surface-2'
                        }`}
                    >
                        <input
                            ref={inputRef}
                            type="file"
                            accept="application/pdf,.pdf"
                            className="sr-only"
                            onChange={(event) => pickFile(event.target.files?.[0])}
                        />
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-accent">
                            <path d="M12 16V4M7 9l5-5 5 5" />
                            <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
                        </svg>
                        {file ? (
                            <>
                                <span className="font-semibold break-all">{file.name}</span>
                                <span className="font-normal text-muted">{formatBytes(file.size)} · click to choose another</span>
                            </>
                        ) : (
                            <>
                                <span className="font-semibold">Drop your PDF here, or click to choose</span>
                                <span className="font-normal text-muted">PDF only, up to 2 MB</span>
                            </>
                        )}
                    </label>
                    {fileError && <span className="text-sm font-medium text-accent-text">{fileError}</span>}
                </div>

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
                        {saving ? 'Uploading…' : isCreate ? 'Create resume' : 'Upload version'}
                    </button>
                </div>
            </div>
        </dialog>
    )
}

export default UploadResumeDialog
