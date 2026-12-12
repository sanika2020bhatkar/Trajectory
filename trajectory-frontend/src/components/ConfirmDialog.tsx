import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

type ConfirmDialogProps = {
    open: boolean
    title: string
    children: ReactNode
    confirmLabel: string
    cancelLabel?: string
    busy?: boolean
    onConfirm: () => void
    onCancel: () => void
}

// A pop-up that asks "are you sure?". Uses the browser's own <dialog>, which keeps
// keyboard focus inside it and closes with the Escape key.
function ConfirmDialog({
                           open,
                           title,
                           children,
                           confirmLabel,
                           cancelLabel = 'Cancel',
                           busy = false,
                           onConfirm,
                           onCancel,
                       }: ConfirmDialogProps) {
    const dialogRef = useRef<HTMLDialogElement>(null)

    useEffect(() => {
        const dialog = dialogRef.current
        if (!dialog) return
        if (open && !dialog.open) dialog.showModal()
        if (!open && dialog.open) dialog.close()
    }, [open])

    return (
        <dialog
            ref={dialogRef}
            onCancel={(event) => {
                event.preventDefault()
                onCancel()
            }}
            className="m-auto w-[min(92vw,30rem)] rounded-card bg-surface p-0 text-ink backdrop:bg-black/50"
        >
            <div className="flex flex-col gap-4 p-7">
                <h2 className="font-display text-2xl font-medium">{title}</h2>
                <div className="text-muted">{children}</div>
                <div className="mt-2 flex flex-wrap justify-end gap-3">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="h-12 rounded-full border border-line-strong px-5 font-medium"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={busy}
                        className="h-12 rounded-full bg-button px-5 font-semibold text-on-button disabled:opacity-60"
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </dialog>
    )
}

export default ConfirmDialog