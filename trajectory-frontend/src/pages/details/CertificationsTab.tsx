import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toErrorResponse } from '../../api/client'
import {
    CERTIFICATE_ACCEPT,
    checkCertificateFile,
    createCertification,
    deleteCertification,
    fetchCertificationFile,
    listCertifications,
    MAX_PER_SECTION,
    removeCertificationFile,
    updateCertification,
    uploadCertificationFile,
} from '../../api/details'
import ConfirmDialog from '../../components/ConfirmDialog'
import CopyButton from '../../components/CopyButton'
import Field, { inputClass } from '../../components/Field'
import FilePreview from '../../components/FilePreview'
import { FormError, saveButtonClass } from '../../components/SettingsCard'
import type { Certification, CertificationRequest, ExpiryStatus } from '../../types/api'
import { formatBytes, formatDate, todayIso } from '../../utils/labels'
import { ICONS, iconButton, secondaryButton, smallButton } from './styles'
import { Icon, PlusIcon, PrivacyNote } from './ui'

type Mode = { kind: 'none' } | { kind: 'add' } | { kind: 'edit'; id: number }

type PendingDelete = { kind: 'certification' | 'file'; certification: Certification }

// The badge next to the name (FR-DET-05, BR-18). Active certifications have none.
const EXPIRY_BADGE: Record<Exclude<ExpiryStatus, 'ACTIVE'>, { text: string; className: string }> = {
    EXPIRED: { text: 'Expired', className: 'bg-red-soft text-red-ink' },
    EXPIRES_SOON: { text: 'Expires soon', className: 'bg-amber-soft text-amber-ink' },
}

// Everything about one certification as plain text, for "Copy all" (FR-DET-08).
function certificationAsText(c: Certification): string {
    return [
        c.name,
        c.provider && `Provider: ${c.provider}`,
        c.credentialId && `Credential ID: ${c.credentialId}`,
        c.credentialUrl && `Credential link: ${c.credentialUrl}`,
        c.issueDate && `Issued: ${formatDate(c.issueDate)}`,
        `Expires: ${c.expiryDate ? formatDate(c.expiryDate) : 'No expiry'}`,
    ]
        .filter(Boolean)
        .join('\n')
}

// My Details → Certifications: name, provider, credential, dates and one file each (FR-DET-03 to 05).
function CertificationsTab() {
    const [items, setItems] = useState<Certification[] | null>(null)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [actionError, setActionError] = useState<string | null>(null)
    const [mode, setMode] = useState<Mode>({ kind: 'none' })
    const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null)
    const [deleting, setDeleting] = useState(false)

    useEffect(() => {
        let ignore = false
        listCertifications()
            .then((data) => {
                if (!ignore) setItems(data)
            })
            .catch((error) => {
                if (!ignore) setLoadError(toErrorResponse(error).message)
            })
        return () => {
            ignore = true
        }
    }, [])

    if (loadError) return <FormError message={loadError} />
    if (!items) return <p className="py-16 text-center text-muted">Loading your certifications…</p>

    const atLimit = items.length >= MAX_PER_SECTION

    // The server decides the order (newest issue date first), so fetch the list after a change.
    const reload = async () => setItems(await listCertifications())

    const replace = (updated: Certification) =>
        setItems((current) => (current ?? []).map((item) => (item.id === updated.id ? updated : item)))

    const add = async (request: CertificationRequest, file: File | null) => {
        const created = await createCertification(request)
        setMode({ kind: 'none' })
        setActionError(null)
        if (file) {
            try {
                await uploadCertificationFile(created.id, file)
            } catch (error) {
                setActionError(
                    `"${created.name}" was saved, but its file wasn't uploaded: ${toErrorResponse(error).message} ` +
                        'Use "Attach file" on it to try again.',
                )
            }
        }
        await reload()
    }

    const save = async (id: number, request: CertificationRequest) => {
        await updateCertification(id, request)
        setMode({ kind: 'none' })
        await reload()
    }

    const confirmDelete = async () => {
        if (!pendingDelete) return
        const { kind, certification } = pendingDelete
        setDeleting(true)
        setActionError(null)
        try {
            if (kind === 'certification') {
                await deleteCertification(certification.id)
                setItems(items.filter((item) => item.id !== certification.id))
            } else {
                replace(await removeCertificationFile(certification.id))
            }
        } catch (error) {
            setActionError(toErrorResponse(error).message)
        } finally {
            setPendingDelete(null)
            setDeleting(false)
        }
    }

    return (
        <div className="flex flex-col gap-5">
            <PrivacyNote />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted">
                    {atLimit
                        ? `${MAX_PER_SECTION} of ${MAX_PER_SECTION} certifications · delete one to add another`
                        : `${items.length} of ${MAX_PER_SECTION} certifications · file: PDF, JPG or PNG, up to 2 MB`}
                </p>
                {items.length > 0 && mode.kind !== 'add' && (
                    <button
                        type="button"
                        onClick={() => setMode({ kind: 'add' })}
                        disabled={atLimit}
                        className={`${saveButtonClass} inline-flex items-center gap-2`}
                    >
                        <PlusIcon />
                        Add certification
                    </button>
                )}
            </div>

            {actionError && <FormError message={actionError} />}

            {mode.kind === 'add' && (
                <CertificationForm
                    title="New certification"
                    submitLabel="Add certification"
                    withFile
                    onSubmit={add}
                    onCancel={() => setMode({ kind: 'none' })}
                />
            )}

            {items.length === 0 && mode.kind !== 'add' && (
                <section className="flex flex-col items-start gap-4 rounded-panel border border-line bg-surface p-5 sm:p-6">
                    <div className="flex flex-col gap-1">
                        <h2 className="text-[1.0625rem] font-semibold">No certifications yet</h2>
                        <p className="text-[0.8125rem] text-muted">
                            Keep each certificate's credential ID, link and dates here, with the certificate itself as
                            a PDF or image, ready to upload to any application form.
                        </p>
                    </div>
                    <button type="button" onClick={() => setMode({ kind: 'add' })} className={`${saveButtonClass} inline-flex items-center gap-2`}>
                        <PlusIcon />
                        Add your first certification
                    </button>
                </section>
            )}

            {items.length > 0 && (
                <ul className="flex flex-col gap-3">
                    {items.map((item) => (
                        <li key={item.id}>
                            {mode.kind === 'edit' && mode.id === item.id ? (
                                <CertificationForm
                                    title={`Edit ${item.name}`}
                                    initial={item}
                                    submitLabel="Save changes"
                                    onSubmit={(request) => save(item.id, request)}
                                    onCancel={() => setMode({ kind: 'none' })}
                                />
                            ) : (
                                <CertificationCard
                                    certification={item}
                                    onChanged={replace}
                                    onEdit={() => setMode({ kind: 'edit', id: item.id })}
                                    onDelete={() => setPendingDelete({ kind: 'certification', certification: item })}
                                    onRemoveFile={() => setPendingDelete({ kind: 'file', certification: item })}
                                />
                            )}
                        </li>
                    ))}
                </ul>
            )}

            <ConfirmDialog
                open={pendingDelete !== null}
                title={pendingDelete?.kind === 'file' ? 'Remove this file?' : 'Delete this certification?'}
                confirmLabel={deleting ? 'Deleting…' : pendingDelete?.kind === 'file' ? 'Remove file' : 'Delete'}
                busy={deleting}
                onConfirm={confirmDelete}
                onCancel={() => setPendingDelete(null)}
            >
                {pendingDelete?.kind === 'file'
                    ? `"${pendingDelete.certification.file?.originalFilename}" will be removed from "${pendingDelete.certification.name}". The certification stays.`
                    : `"${pendingDelete?.certification.name}"${pendingDelete?.certification.file ? ' and its file' : ''} will be deleted. This can't be undone.`}
            </ConfirmDialog>
        </div>
    )
}

type CardProps = {
    certification: Certification
    onChanged: (updated: Certification) => void
    onEdit: () => void
    onDelete: () => void
    onRemoveFile: () => void
}

function CertificationCard({ certification: c, onChanged, onEdit, onDelete, onRemoveFile }: CardProps) {
    const [showPreview, setShowPreview] = useState(false)
    const [uploading, setUploading] = useState(false)
    const [fileError, setFileError] = useState<string | null>(null)
    const fileInput = useRef<HTMLInputElement>(null)
    const badge = c.expiryStatus && c.expiryStatus !== 'ACTIVE' ? EXPIRY_BADGE[c.expiryStatus] : null

    const upload = async (file: File | undefined) => {
        if (fileInput.current) fileInput.current.value = '' // so choosing the same file again still works
        if (!file) return
        const problem = checkCertificateFile(file)
        setFileError(problem)
        if (problem) return
        setUploading(true)
        try {
            onChanged(await uploadCertificationFile(c.id, file))
        } catch (error) {
            setFileError(toErrorResponse(error).message)
        } finally {
            setUploading(false)
        }
    }

    return (
        <article className="flex flex-col gap-4 rounded-panel border border-line bg-surface p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-[1.0625rem] font-semibold [overflow-wrap:anywhere]">{c.name}</h2>
                        {badge && (
                            <span className={`rounded-full px-2.5 py-0.5 text-[0.75rem] font-semibold ${badge.className}`}>
                                {badge.text}
                            </span>
                        )}
                    </div>
                    {c.provider && <p className="text-sm text-muted">{c.provider}</p>}
                </div>
                <div className="flex items-center gap-1">
                    <CopyButton text={certificationAsText(c)} label={`Copy all details of ${c.name}`}>
                        Copy all
                    </CopyButton>
                    <span className="ml-auto flex items-center sm:ml-1">
                        <button type="button" onClick={onEdit} aria-label={`Edit ${c.name}`} className={iconButton}>
                            <Icon d={ICONS.edit} />
                        </button>
                        <button type="button" onClick={onDelete} aria-label={`Delete ${c.name}`} className={iconButton}>
                            <Icon d={ICONS.delete} />
                        </button>
                    </span>
                </div>
            </div>

            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                {c.credentialId && (
                    <Row label="Credential ID">
                        <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{c.credentialId}</span>
                        <CopyButton text={c.credentialId} label={`Copy credential ID of ${c.name}`} />
                    </Row>
                )}
                {c.credentialUrl && (
                    <Row label="Credential link">
                        <a
                            href={c.credentialUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="min-w-0 truncate font-medium text-accent-text hover:underline"
                        >
                            {c.credentialUrl.replace(/^https?:\/\//, '')}
                        </a>
                        <CopyButton text={c.credentialUrl} label={`Copy credential link of ${c.name}`} />
                    </Row>
                )}
                <Row label="Issued">
                    <span className="font-medium">{c.issueDate ? formatDate(c.issueDate) : '—'}</span>
                </Row>
                <Row label="Expires">
                    <span className="font-medium">{c.expiryDate ? formatDate(c.expiryDate) : 'No expiry'}</span>
                </Row>
            </dl>

            <div className="flex flex-col gap-3 border-t border-line pt-4">
                <input
                    ref={fileInput}
                    type="file"
                    accept={CERTIFICATE_ACCEPT}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                    onChange={(event) => upload(event.target.files?.[0])}
                />
                {c.file ? (
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-center gap-2.5">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
                                <Icon d={ICONS.file} />
                            </span>
                            <div className="flex min-w-0 flex-col">
                                <span className="truncate text-sm font-semibold">{c.file.originalFilename}</span>
                                <span className="text-[0.75rem] text-muted">
                                    {fileKind(c.file.contentType)} · {formatBytes(c.file.sizeBytes)}
                                </span>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <button type="button" onClick={() => setShowPreview(!showPreview)} aria-expanded={showPreview} className={smallButton}>
                                <Icon d={ICONS.eye} small />
                                {showPreview ? 'Hide preview' : 'Preview'}
                            </button>
                            <button type="button" onClick={() => fileInput.current?.click()} disabled={uploading} className={smallButton}>
                                <Icon d={ICONS.upload} small />
                                {uploading ? 'Uploading…' : 'Replace'}
                            </button>
                            <button type="button" onClick={onRemoveFile} disabled={uploading} className={smallButton}>
                                Remove
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-wrap items-center gap-3">
                        <button type="button" onClick={() => fileInput.current?.click()} disabled={uploading} className={smallButton}>
                            <Icon d={ICONS.upload} small />
                            {uploading ? 'Uploading…' : 'Attach file'}
                        </button>
                        <span className="text-[0.8125rem] text-muted">No file yet · PDF, JPG or PNG, up to 2 MB</span>
                    </div>
                )}
                {fileError && (
                    <p role="alert" className="text-[0.8125rem] font-medium text-accent-text">
                        {fileError}
                    </p>
                )}
                {c.file && showPreview && (
                    <FilePreview
                        fileKey={`${c.id}-${c.file.uploadedAt}`}
                        load={() => fetchCertificationFile(c.id)}
                        filename={c.file.originalFilename}
                        contentType={c.file.contentType}
                    />
                )}
            </div>
        </article>
    )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="flex min-w-0 flex-col gap-1">
            <dt className="text-[0.75rem] font-semibold tracking-[0.04em] text-muted uppercase">{label}</dt>
            <dd className="flex min-w-0 items-center gap-2">{children}</dd>
        </div>
    )
}

function fileKind(contentType: string): string {
    if (contentType === 'application/pdf') return 'PDF'
    if (contentType === 'image/png') return 'PNG image'
    return 'JPG image'
}

// The form keeps every field as text; an empty box means "not given" (null) when sent.
type FormValues = {
    name: string
    provider: string
    credentialId: string
    credentialUrl: string
    issueDate: string
    expiryDate: string
}

const FIELDS = ['name', 'provider', 'credentialId', 'credentialUrl', 'issueDate', 'expiryDate'] as const

type FormProps = {
    title: string
    initial?: Certification
    submitLabel: string
    withFile?: boolean // the "add" form can attach a file straight away
    onSubmit: (request: CertificationRequest, file: File | null) => Promise<void>
    onCancel: () => void
}

function CertificationForm({ title, initial, submitLabel, withFile = false, onSubmit, onCancel }: FormProps) {
    const [formError, setFormError] = useState<string | null>(null)
    const [file, setFile] = useState<File | null>(null)
    const [fileError, setFileError] = useState<string | null>(null)
    const {
        register,
        handleSubmit,
        setError,
        setFocus,
        control,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({
        defaultValues: {
            name: initial?.name ?? '',
            provider: initial?.provider ?? '',
            credentialId: initial?.credentialId ?? '',
            credentialUrl: initial?.credentialUrl ?? '',
            issueDate: initial?.issueDate ?? '',
            expiryDate: initial?.expiryDate ?? '',
        },
    })
    const issueDate = useWatch({ control, name: 'issueDate' })

    useEffect(() => {
        setFocus('name')
    }, [setFocus])

    const chooseFile = (chosen: File | undefined) => {
        const problem = chosen ? checkCertificateFile(chosen) : null
        setFileError(problem)
        setFile(chosen && !problem ? chosen : null)
    }

    const submit = async (data: FormValues) => {
        setFormError(null)
        if (fileError) return // a wrong file is chosen: fix or clear it first
        const blank = (value: string) => (value.trim() === '' ? null : value.trim())
        try {
            await onSubmit(
                {
                    name: data.name.trim(),
                    provider: blank(data.provider),
                    credentialId: blank(data.credentialId),
                    credentialUrl: blank(data.credentialUrl),
                    issueDate: blank(data.issueDate),
                    expiryDate: blank(data.expiryDate),
                },
                file,
            )
        } catch (error) {
            const apiError = toErrorResponse(error)
            let shown = false
            for (const fieldError of apiError.fieldErrors) {
                const field = FIELDS.find((name) => name === fieldError.field)
                if (field) {
                    setError(field, { message: fieldError.message })
                    shown = true
                }
            }
            if (!shown) setFormError(apiError.message)
        }
    }

    const optional = (max: number, label: string) => ({
        maxLength: { value: max, message: `${label} must be at most ${max.toLocaleString('en-IN')} characters.` },
    })

    return (
        <form
            onSubmit={handleSubmit(submit)}
            onKeyDown={(event) => {
                if (event.key === 'Escape') onCancel()
            }}
            noValidate
            aria-label={title}
            className="flex flex-col gap-4 rounded-panel border border-line bg-surface p-5 sm:p-6"
        >
            <h2 className="text-[1.0625rem] font-semibold">{title}</h2>
            {formError && <FormError message={formError} />}

            <Field label="Name" error={errors.name?.message}>
                <input
                    placeholder="e.g. AWS Certified Cloud Practitioner"
                    className={inputClass}
                    aria-invalid={errors.name ? true : undefined}
                    {...register('name', {
                        validate: (value) => value.trim() !== '' || 'Name is required.',
                        maxLength: { value: 150, message: 'Name must be at most 150 characters.' },
                    })}
                />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Provider (optional)" error={errors.provider?.message}>
                    <input placeholder="e.g. Coursera" className={inputClass} aria-invalid={errors.provider ? true : undefined} {...register('provider', optional(150, 'Provider'))} />
                </Field>
                <Field label="Credential ID (optional)" error={errors.credentialId?.message}>
                    <input className={inputClass} aria-invalid={errors.credentialId ? true : undefined} {...register('credentialId', optional(100, 'Credential ID'))} />
                </Field>
            </div>

            <Field label="Credential link (optional)" error={errors.credentialUrl?.message}>
                <input
                    type="url"
                    inputMode="url"
                    placeholder="https://"
                    className={inputClass}
                    aria-invalid={errors.credentialUrl ? true : undefined}
                    {...register('credentialUrl', {
                        ...optional(2048, 'Credential link'),
                        pattern: { value: /^\s*(https?:\/\/\S+)?\s*$/, message: 'Must be a valid http or https URL.' },
                    })}
                />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Issue date (optional)" error={errors.issueDate?.message}>
                    <input
                        type="date"
                        max={todayIso()}
                        className={inputClass}
                        aria-invalid={errors.issueDate ? true : undefined}
                        {...register('issueDate', {
                            validate: (value) => !value || value <= todayIso() || "Issue date can't be in the future.",
                        })}
                    />
                </Field>
                <Field label="Expiry date (empty = no expiry)" error={errors.expiryDate?.message}>
                    <input
                        type="date"
                        min={issueDate || undefined}
                        className={inputClass}
                        aria-invalid={errors.expiryDate ? true : undefined}
                        {...register('expiryDate', {
                            validate: (value, values) =>
                                !value || !values.issueDate || value >= values.issueDate || "Expiry date can't be before the issue date.",
                        })}
                    />
                </Field>
            </div>

            {withFile && (
                <Field label="Certificate file (optional)" error={fileError ?? undefined}>
                    <input
                        type="file"
                        accept={CERTIFICATE_ACCEPT}
                        onChange={(event) => chooseFile(event.target.files?.[0])}
                        className="text-[0.8125rem] font-normal text-muted file:mr-3 file:h-9 file:cursor-pointer file:rounded-lg file:border file:border-line-strong file:bg-surface file:px-3 file:text-[0.8125rem] file:font-semibold file:text-ink"
                    />
                    <span className="font-normal text-muted">PDF, JPG or PNG, up to 2 MB. You can also attach it later.</span>
                </Field>
            )}

            <div className="flex flex-wrap items-center gap-3">
                <button type="submit" disabled={isSubmitting} className={saveButtonClass}>
                    {isSubmitting ? 'Saving…' : submitLabel}
                </button>
                <button type="button" onClick={onCancel} className={secondaryButton}>
                    Cancel
                </button>
            </div>
        </form>
    )
}

export default CertificationsTab
