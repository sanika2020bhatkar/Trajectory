import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { toErrorResponse } from '../../api/client'
import { MAX_PER_SECTION } from '../../api/details'
import ConfirmDialog from '../../components/ConfirmDialog'
import { FormError, saveButtonClass } from '../../components/SettingsCard'
import { PlusIcon, PrivacyNote } from './ui'

export type EntryFormProps<T, R> = {
    title: string
    submitLabel: string
    initial?: T // given when editing
    onSubmit: (request: R) => Promise<void> // throws the API error, so the form can show it
    onCancel: () => void
}

export type EntryCardProps<T> = {
    item: T
    onEdit: () => void
    onDelete: () => void
}

type SectionTabProps<T extends { id: number }, R> = {
    singular: string // "project"
    plural: string // "projects"
    emptyText: string
    load: () => Promise<T[]>
    create: (request: R) => Promise<T>
    update: (id: number, request: R) => Promise<T>
    remove: (id: number) => Promise<void>
    nameOf: (item: T) => string
    renderCard: (props: EntryCardProps<T>) => ReactNode
    renderForm: (props: EntryFormProps<T, R>) => ReactNode
}

type Mode = { kind: 'none' } | { kind: 'add' } | { kind: 'edit'; id: number }

// Everything the Projects, Experience and Education tabs have in common: loading the list,
// the count and the limit (BR-16), Add, Edit in place, and Delete with a confirmation.
// Each tab only supplies its own card and form.
function SectionTab<T extends { id: number }, R>({
    singular,
    plural,
    emptyText,
    load,
    create,
    update,
    remove,
    nameOf,
    renderCard,
    renderForm,
}: SectionTabProps<T, R>) {
    const [items, setItems] = useState<T[] | null>(null)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [actionError, setActionError] = useState<string | null>(null)
    const [mode, setMode] = useState<Mode>({ kind: 'none' })
    const [pendingDelete, setPendingDelete] = useState<T | null>(null)
    const [deleting, setDeleting] = useState(false)

    useEffect(() => {
        let ignore = false
        load()
            .then((data) => {
                if (!ignore) setItems(data)
            })
            .catch((error) => {
                if (!ignore) setLoadError(toErrorResponse(error).message)
            })
        return () => {
            ignore = true
        }
        // `load` is a fixed API function, so this runs once when the tab opens.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    if (loadError) return <FormError message={loadError} />
    if (!items) return <p className="py-16 text-center text-muted">Loading your {plural}…</p>

    const atLimit = items.length >= MAX_PER_SECTION
    const capital = singular.charAt(0).toUpperCase() + singular.slice(1)

    // The server decides the order, so fetch the list again after a change.
    const add = async (request: R) => {
        await create(request)
        setMode({ kind: 'none' })
        setItems(await load())
    }

    const save = async (id: number, request: R) => {
        await update(id, request)
        setMode({ kind: 'none' })
        setItems(await load())
    }

    const confirmDelete = async () => {
        if (!pendingDelete) return
        setDeleting(true)
        setActionError(null)
        try {
            await remove(pendingDelete.id)
            setItems(items.filter((item) => item.id !== pendingDelete.id))
        } catch (error) {
            setActionError(toErrorResponse(error).message)
        } finally {
            setPendingDelete(null)
            setDeleting(false)
        }
    }

    const addButton = (label: string) => (
        <button
            type="button"
            onClick={() => setMode({ kind: 'add' })}
            disabled={atLimit}
            className={`${saveButtonClass} inline-flex items-center gap-2`}
        >
            <PlusIcon />
            {label}
        </button>
    )

    return (
        <div className="flex flex-col gap-5">
            <PrivacyNote />

            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted">
                    {atLimit
                        ? `${MAX_PER_SECTION} of ${MAX_PER_SECTION} ${plural} · delete one to add another`
                        : `${items.length} of ${MAX_PER_SECTION} ${plural}`}
                </p>
                {items.length > 0 && mode.kind !== 'add' && addButton(`Add ${singular}`)}
            </div>

            {actionError && <FormError message={actionError} />}

            {mode.kind === 'add' &&
                renderForm({
                    title: `New ${singular}`,
                    submitLabel: `Add ${singular}`,
                    onSubmit: add,
                    onCancel: () => setMode({ kind: 'none' }),
                })}

            {items.length === 0 && mode.kind !== 'add' && (
                <section className="flex flex-col items-start gap-4 rounded-panel border border-line bg-surface p-5 sm:p-6">
                    <div className="flex flex-col gap-1">
                        <h2 className="text-[1.0625rem] font-semibold">No {plural} yet</h2>
                        <p className="text-[0.8125rem] text-muted">{emptyText}</p>
                    </div>
                    {addButton(`Add your first ${singular}`)}
                </section>
            )}

            {items.length > 0 && (
                <ul className="flex flex-col gap-3">
                    {items.map((item) => (
                        <li key={item.id}>
                            {mode.kind === 'edit' && mode.id === item.id
                                ? renderForm({
                                      title: `Edit ${nameOf(item)}`,
                                      submitLabel: 'Save changes',
                                      initial: item,
                                      onSubmit: (request) => save(item.id, request),
                                      onCancel: () => setMode({ kind: 'none' }),
                                  })
                                : renderCard({
                                      item,
                                      onEdit: () => setMode({ kind: 'edit', id: item.id }),
                                      onDelete: () => setPendingDelete(item),
                                  })}
                        </li>
                    ))}
                </ul>
            )}

            <ConfirmDialog
                open={pendingDelete !== null}
                title={`Delete this ${singular}?`}
                confirmLabel={deleting ? 'Deleting…' : 'Delete'}
                busy={deleting}
                onConfirm={confirmDelete}
                onCancel={() => setPendingDelete(null)}
            >
                {capital} "{pendingDelete ? nameOf(pendingDelete) : ''}" will be deleted. This can't be undone.
            </ConfirmDialog>
        </div>
    )
}

export default SectionTab
