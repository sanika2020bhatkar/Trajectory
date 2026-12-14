import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toErrorResponse } from '../../api/client'
import {
    createQuickDetail,
    deleteQuickDetail,
    listQuickDetails,
    MAX_PER_SECTION,
    reorderQuickDetails,
    updateQuickDetail,
} from '../../api/details'
import ConfirmDialog from '../../components/ConfirmDialog'
import CopyButton from '../../components/CopyButton'
import Field, { inputClass } from '../../components/Field'
import { FormError, saveButtonClass } from '../../components/SettingsCard'
import type { QuickDetail, QuickDetailRequest } from '../../types/api'

// Labels people type into most forms (FR-DET-02). Offered when the list is empty,
// and as suggestions while typing a label.
const SUGGESTED_LABELS = ['Full name', 'Email', 'Phone', 'LinkedIn', 'GitHub', 'Portfolio', 'Address', 'Skills']

const secondaryButton =
    'inline-flex h-11 items-center rounded-[0.625rem] border border-line-strong bg-surface px-4 text-sm font-semibold hover:bg-surface-2 disabled:opacity-50'
const iconButton =
    'flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-soft hover:bg-surface-2 hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent'

// What the form is doing: nothing, adding a new detail (maybe with a suggested label), or editing one.
type Mode = { kind: 'none' } | { kind: 'add'; label: string } | { kind: 'edit'; id: number }

// My Details → Quick details: label + value pairs with copy buttons, in the user's own order.
function QuickDetailsTab() {
    const [items, setItems] = useState<QuickDetail[] | null>(null)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [actionError, setActionError] = useState<string | null>(null)
    const [mode, setMode] = useState<Mode>({ kind: 'none' })
    const [pendingDelete, setPendingDelete] = useState<QuickDetail | null>(null)
    const [deleting, setDeleting] = useState(false)
    const [moving, setMoving] = useState(false)
    // After a move, keyboard focus follows the detail that moved.
    const focusAfterMove = useRef<{ id: number; direction: 'up' | 'down' } | null>(null)

    useEffect(() => {
        let ignore = false
        listQuickDetails()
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

    useEffect(() => {
        const target = focusAfterMove.current
        if (!target) return
        focusAfterMove.current = null
        const same = document.querySelector<HTMLButtonElement>(`[data-move="${target.id}-${target.direction}"]`)
        const other = document.querySelector<HTMLButtonElement>(
            `[data-move="${target.id}-${target.direction === 'up' ? 'down' : 'up'}"]`,
        )
        // At the top or bottom the same button is now disabled, so use the other one.
        ;(same && !same.disabled ? same : other)?.focus()
    }, [items])

    if (loadError) return <FormError message={loadError} />
    if (!items) return <p className="py-16 text-center text-muted">Loading your quick details…</p>

    const atLimit = items.length >= MAX_PER_SECTION
    const unusedSuggestions = SUGGESTED_LABELS.filter(
        (label) => !items.some((item) => item.label.toLowerCase() === label.toLowerCase()),
    )

    const add = async (request: QuickDetailRequest) => {
        const created = await createQuickDetail(request)
        setItems([...items, created]) // a new detail goes to the end (BR-19)
        setMode({ kind: 'none' })
    }

    const save = async (id: number, request: QuickDetailRequest) => {
        const updated = await updateQuickDetail(id, request)
        setItems(items.map((item) => (item.id === id ? updated : item)))
        setMode({ kind: 'none' })
    }

    const move = async (index: number, direction: 'up' | 'down') => {
        // One move at a time. (The buttons stay enabled meanwhile, so keyboard focus isn't lost.)
        if (moving) return
        const other = direction === 'up' ? index - 1 : index + 1
        const reordered = [...items]
        ;[reordered[index], reordered[other]] = [reordered[other], reordered[index]]
        focusAfterMove.current = { id: items[index].id, direction }
        setItems(reordered) // show the new order straight away
        setActionError(null)
        setMoving(true)
        try {
            setItems(await reorderQuickDetails(reordered.map((item) => item.id)))
        } catch (error) {
            setActionError(toErrorResponse(error).message)
            setItems(await listQuickDetails().catch(() => items)) // back to what is saved
        } finally {
            setMoving(false)
        }
    }

    const confirmDelete = async () => {
        if (!pendingDelete) return
        setDeleting(true)
        setActionError(null)
        try {
            await deleteQuickDetail(pendingDelete.id)
            setItems(items.filter((item) => item.id !== pendingDelete.id))
            setPendingDelete(null)
        } catch (error) {
            setActionError(toErrorResponse(error).message)
            setPendingDelete(null)
        } finally {
            setDeleting(false)
        }
    }

    return (
        <div className="flex flex-col gap-5">
            <PrivacyNote />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted">
                    {atLimit
                        ? `${MAX_PER_SECTION} of ${MAX_PER_SECTION} quick details · delete one to add another`
                        : `${items.length} of ${MAX_PER_SECTION} quick details`}
                </p>
                {items.length > 0 && mode.kind !== 'add' && (
                    <button
                        type="button"
                        onClick={() => setMode({ kind: 'add', label: '' })}
                        disabled={atLimit}
                        className={`${saveButtonClass} inline-flex items-center gap-2`}
                    >
                        <PlusIcon />
                        Add detail
                    </button>
                )}
            </div>

            {actionError && <FormError message={actionError} />}

            {mode.kind === 'add' && (
                <DetailForm
                    title="New quick detail"
                    initial={{ label: mode.label, value: '' }}
                    suggestions={unusedSuggestions}
                    submitLabel="Add detail"
                    onSubmit={add}
                    onCancel={() => setMode({ kind: 'none' })}
                />
            )}

            {items.length === 0 && mode.kind !== 'add' && (
                <section className="flex flex-col gap-4 rounded-panel border border-line bg-surface p-5 sm:p-6">
                    <div className="flex flex-col gap-1">
                        <h2 className="text-[1.0625rem] font-semibold">Add the details you type most often</h2>
                        <p className="text-[0.8125rem] text-muted">
                            Pick a label to start, or add your own. Each value gets a Copy button.
                        </p>
                    </div>
                    <ul className="flex flex-wrap gap-2">
                        {SUGGESTED_LABELS.map((label) => (
                            <li key={label}>
                                <button
                                    type="button"
                                    onClick={() => setMode({ kind: 'add', label })}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3.5 text-[0.8125rem] font-semibold hover:border-accent hover:text-accent-text"
                                >
                                    <PlusIcon small />
                                    {label}
                                </button>
                            </li>
                        ))}
                    </ul>
                    <div>
                        <button type="button" onClick={() => setMode({ kind: 'add', label: '' })} className={secondaryButton}>
                            Add your own
                        </button>
                    </div>
                </section>
            )}

            {items.length > 0 && (
                <ul className="flex flex-col overflow-hidden rounded-panel border border-line bg-surface">
                    {items.map((item, index) => (
                        <li key={item.id} className="border-b border-line last:border-b-0">
                            {mode.kind === 'edit' && mode.id === item.id ? (
                                <div className="p-3 sm:p-4">
                                    <DetailForm
                                        title={`Edit ${item.label}`}
                                        initial={{ label: item.label, value: item.value }}
                                        suggestions={unusedSuggestions}
                                        submitLabel="Save changes"
                                        onSubmit={(request) => save(item.id, request)}
                                        onCancel={() => setMode({ kind: 'none' })}
                                        embedded
                                    />
                                </div>
                            ) : (
                                <div className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-start sm:gap-4 sm:px-5">
                                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                        <span className="text-[0.75rem] font-semibold tracking-[0.04em] text-muted uppercase">
                                            {item.label}
                                        </span>
                                        <span className="text-[0.9375rem] whitespace-pre-wrap [overflow-wrap:anywhere]">{item.value}</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <CopyButton text={item.value} label={`Copy ${item.label}`} />
                                        <span className="ml-auto flex items-center sm:ml-1">
                                            <button
                                                type="button"
                                                data-move={`${item.id}-up`}
                                                onClick={() => move(index, 'up')}
                                                disabled={index === 0}
                                                aria-label={`Move ${item.label} up`}
                                                className={iconButton}
                                            >
                                                <Icon d="M12 19V5M6 11l6-6 6 6" />
                                            </button>
                                            <button
                                                type="button"
                                                data-move={`${item.id}-down`}
                                                onClick={() => move(index, 'down')}
                                                disabled={index === items.length - 1}
                                                aria-label={`Move ${item.label} down`}
                                                className={iconButton}
                                            >
                                                <Icon d="M12 5v14M6 13l6 6 6-6" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setMode({ kind: 'edit', id: item.id })}
                                                aria-label={`Edit ${item.label}`}
                                                className={iconButton}
                                            >
                                                <Icon d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setPendingDelete(item)}
                                                aria-label={`Delete ${item.label}`}
                                                className={iconButton}
                                            >
                                                <Icon d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                                            </button>
                                        </span>
                                    </div>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            <ConfirmDialog
                open={pendingDelete !== null}
                title="Delete this quick detail?"
                confirmLabel={deleting ? 'Deleting…' : 'Delete'}
                busy={deleting}
                onConfirm={confirmDelete}
                onCancel={() => setPendingDelete(null)}
            >
                "{pendingDelete?.label}" will be removed from My Details. This can't be undone.
            </ConfirmDialog>
        </div>
    )
}

// The reminder that ID numbers and passwords don't belong here (FR-DET-09, BR-20).
function PrivacyNote() {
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

type DetailFormProps = {
    title: string
    initial: QuickDetailRequest
    suggestions: string[]
    submitLabel: string
    onSubmit: (request: QuickDetailRequest) => Promise<void>
    onCancel: () => void
    embedded?: boolean // inside a list row: no card of its own
}

// The add / edit form: a label (with suggestions) and a value (several lines allowed).
function DetailForm({ title, initial, suggestions, submitLabel, onSubmit, onCancel, embedded = false }: DetailFormProps) {
    const [formError, setFormError] = useState<string | null>(null)
    const {
        register,
        handleSubmit,
        setError,
        setFocus,
        formState: { errors, isSubmitting },
    } = useForm<QuickDetailRequest>({ defaultValues: initial })

    // Start typing straight away: in the value box when the label is already filled in.
    useEffect(() => {
        setFocus(initial.label ? 'value' : 'label')
    }, [setFocus, initial.label])

    const submit = async (data: QuickDetailRequest) => {
        setFormError(null)
        try {
            await onSubmit({ label: data.label.trim(), value: data.value.trim() })
        } catch (error) {
            const apiError = toErrorResponse(error)
            let shown = false
            for (const fieldError of apiError.fieldErrors) {
                if (fieldError.field === 'label' || fieldError.field === 'value') {
                    setError(fieldError.field, { message: fieldError.message })
                    shown = true
                }
            }
            if (!shown) setFormError(apiError.message)
        }
    }

    const listId = `label-suggestions-${title.replace(/\W+/g, '-')}`

    return (
        <form
            onSubmit={handleSubmit(submit)}
            onKeyDown={(event) => {
                if (event.key === 'Escape') onCancel()
            }}
            noValidate
            aria-label={title}
            className={embedded ? 'flex flex-col gap-4' : 'flex flex-col gap-4 rounded-panel border border-line bg-surface p-5 sm:p-6'}
        >
            {!embedded && <h2 className="text-[1.0625rem] font-semibold">{title}</h2>}
            {formError && <FormError message={formError} />}

            <Field label="Label" error={errors.label?.message}>
                <input
                    list={listId}
                    autoComplete="off"
                    placeholder="e.g. LinkedIn"
                    className={inputClass}
                    aria-invalid={errors.label ? true : undefined}
                    {...register('label', {
                        validate: (value) => value.trim() !== '' || 'Label is required.',
                        maxLength: { value: 60, message: 'Label must be at most 60 characters.' },
                    })}
                />
                <datalist id={listId}>
                    {suggestions.map((label) => (
                        <option key={label} value={label} />
                    ))}
                </datalist>
            </Field>

            <Field label="Value" error={errors.value?.message}>
                <textarea
                    rows={3}
                    placeholder="e.g. https://www.linkedin.com/in/your-name"
                    className={`${inputClass} h-auto min-h-[5.5rem] resize-y py-2.5 leading-normal`}
                    aria-invalid={errors.value ? true : undefined}
                    {...register('value', {
                        validate: (value) => value.trim() !== '' || 'Value is required.',
                        maxLength: { value: 2000, message: 'Value must be at most 2,000 characters.' },
                    })}
                />
            </Field>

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

function Icon({ d }: { d: string }) {
    return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-[1.0625rem]">
            <path d={d} />
        </svg>
    )
}

function PlusIcon({ small = false }: { small?: boolean }) {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" className={small ? 'size-3.5' : 'size-4'}>
            <path d="M12 5v14M5 12h14" />
        </svg>
    )
}

export default QuickDetailsTab
