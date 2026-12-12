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
            className="m-auto w-[min(92vw,30rem)] rounded-panel border border-line bg-surface p-0 text-ink backdrop:bg-black/50"
        >
            <div className="flex flex-col gap-3 p-6">
                <h2 className="font-display text-[1.375rem] font-medium tracking-display">{title}</h2>
                <div className="text-[0.9375rem] text-muted">{children}</div>
                <div className="mt-2 flex flex-wrap justify-end gap-3">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="h-11 rounded-[0.625rem] border border-line-strong bg-surface px-4 text-sm font-semibold"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={busy}
                        className="h-11 rounded-[0.625rem] bg-button px-[1.125rem] text-sm font-semibold text-on-button disabled:opacity-60"
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </dialog>
    )
}

export default ConfirmDialog