// Small components shared by the My Details tabs. (Class names and icon drawings are in styles.ts.)

import type { FormEvent, ReactNode } from 'react'
import CopyButton from '../../components/CopyButton'
import { FormError, saveButtonClass } from '../../components/SettingsCard'
import { ICONS, iconButton, secondaryButton } from './styles'

// The reminder that ID numbers and passwords don't belong here (FR-DET-09, BR-20).
export function PrivacyNote() {
    return (
        <p className="flex gap-2.5 rounded-[0.625rem] border border-line bg-surface-2 px-4 py-3 text-[0.8125rem] text-ink-soft">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-px size-4 shrink-0">
                <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
            </svg>
            <span>
                Don't save government ID numbers (Aadhaar, PAN, passport, voter ID, driving licence) or passwords
                here. Trajectory refuses them to keep you safe.
            </span>
        </p>
    )
}

export function Icon({ d, small = false }: { d: string; small?: boolean }) {
    return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={small ? 'size-3.5' : 'size-[1.0625rem]'}>
            <path d={d} />
        </svg>
    )
}

export function PlusIcon({ small = false }: { small?: boolean }) {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" className={small ? 'size-3.5' : 'size-4'}>
            <path d="M12 5v14M5 12h14" />
        </svg>
    )
}

// One labelled value on a card: a small grey label above, the value (and maybe a Copy button) below.
export function Row({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
    return (
        <div className={`flex min-w-0 flex-col gap-1 ${wide ? 'sm:col-span-2' : ''}`}>
            <dt className="text-[0.75rem] font-semibold tracking-[0.04em] text-muted uppercase">{label}</dt>
            <dd className="flex min-w-0 items-center gap-2">{children}</dd>
        </div>
    )
}

type FormShellProps = {
    title: string
    submitLabel: string
    submitting: boolean
    formError: string | null
    onSubmit: (event: FormEvent<HTMLFormElement>) => void
    onCancel: () => void
    children: ReactNode
}

// The frame of every add / edit form: a card with a title, the fields, and Save + Cancel.
// Escape cancels.
export function FormShell({ title, submitLabel, submitting, formError, onSubmit, onCancel, children }: FormShellProps) {
    return (
        <form
            onSubmit={onSubmit}
            onKeyDown={(event) => {
                if (event.key === 'Escape') onCancel()
            }}
            noValidate
            aria-label={title}
            className="flex flex-col gap-4 rounded-panel border border-line bg-surface p-5 sm:p-6"
        >
            <h2 className="text-[1.0625rem] font-semibold">{title}</h2>
            {formError && <FormError message={formError} />}
            {children}
            <div className="flex flex-wrap items-center gap-3">
                <button type="submit" disabled={submitting} className={saveButtonClass}>
                    {submitting ? 'Saving…' : submitLabel}
                </button>
                <button type="button" onClick={onCancel} className={secondaryButton}>
                    Cancel
                </button>
            </div>
        </form>
    )
}

type EntryCardFrameProps = {
    title: string
    subtitle?: string | null
    badge?: ReactNode
    copyAllText: string
    onEdit: () => void
    onDelete: () => void
    children: ReactNode
}

// The card around one project, experience or education entry: the title with an optional
// badge, a subtitle, then Copy all, Edit and Delete, and the entry's details underneath.
export function EntryCardFrame({ title, subtitle, badge, copyAllText, onEdit, onDelete, children }: EntryCardFrameProps) {
    return (
        <article className="flex flex-col gap-4 rounded-panel border border-line bg-surface p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-[1.0625rem] font-semibold [overflow-wrap:anywhere]">{title}</h2>
                        {badge}
                    </div>
                    {subtitle && <p className="text-sm text-muted [overflow-wrap:anywhere]">{subtitle}</p>}
                </div>
                <div className="flex items-center gap-1">
                    <CopyButton text={copyAllText} label={`Copy all details of ${title}`}>
                        Copy all
                    </CopyButton>
                    <span className="ml-auto flex items-center sm:ml-1">
                        <button type="button" onClick={onEdit} aria-label={`Edit ${title}`} className={iconButton}>
                            <Icon d={ICONS.edit} />
                        </button>
                        <button type="button" onClick={onDelete} aria-label={`Delete ${title}`} className={iconButton}>
                            <Icon d={ICONS.delete} />
                        </button>
                    </span>
                </div>
            </div>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">{children}</dl>
        </article>
    )
}

// A link that shows without "https://", with a Copy button next to it.
export function LinkValue({ url, copyLabel }: { url: string; copyLabel: string }) {
    return (
        <>
            <a href={url} target="_blank" rel="noreferrer" className="min-w-0 truncate font-medium text-accent-text hover:underline">
                {url.replace(/^https?:\/\//, '')}
            </a>
            <CopyButton text={url} label={copyLabel} />
        </>
    )
}

// Several lines of text (a description) with a Copy button underneath.
export function LongValue({ text, copyLabel }: { text: string; copyLabel: string }) {
    return (
        <div className="flex min-w-0 flex-col items-start gap-2">
            <p className="whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">{text}</p>
            <CopyButton text={text} label={copyLabel} />
        </div>
    )
}
