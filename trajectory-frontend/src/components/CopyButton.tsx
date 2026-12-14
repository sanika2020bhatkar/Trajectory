import { useEffect, useRef, useState } from 'react'

type CopyButtonProps = {
    text: string // what goes on the clipboard
    label: string // what a screen reader hears, e.g. "Copy LinkedIn"
    children?: string // visible text; just "Copy" when not given
}

// Copies text to the clipboard and says "Copied" for two seconds (FR-DET-08).
function CopyButton({ text, label, children = 'Copy' }: CopyButtonProps) {
    const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
    const timer = useRef<number | undefined>(undefined)

    useEffect(() => () => window.clearTimeout(timer.current), [])

    const copy = async () => {
        let ok = true
        try {
            await navigator.clipboard.writeText(text)
        } catch {
            ok = copyTheOldWay(text)
        }
        setState(ok ? 'copied' : 'failed')
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setState('idle'), 2000)
    }

    return (
        <>
        <button
            type="button"
            onClick={copy}
            aria-label={label}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-[0.8125rem] font-semibold transition-colors ${
                state === 'copied'
                    ? 'border-green-soft bg-green-soft text-green-ink'
                    : 'border-line-strong bg-surface text-ink hover:bg-surface-2'
            }`}
        >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
                {state === 'copied' ? (
                    <path d="M5 12l5 5 9-10" />
                ) : (
                    <path d="M9 9h10v12H9zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
                )}
            </svg>
            {state === 'copied' ? 'Copied' : state === 'failed' ? "Couldn't copy" : children}
        </button>
        {/* Screen readers announce the result (the button's own name stays "Copy …") */}
        <span role="status" className="sr-only">
            {state === 'copied' ? 'Copied' : state === 'failed' ? "Couldn't copy" : ''}
        </span>
        </>
    )
}

// Older browsers, or a page not served over HTTPS, have no navigator.clipboard.
// This puts the text in a hidden box, selects it and asks the browser to copy.
function copyTheOldWay(text: string): boolean {
    const box = document.createElement('textarea')
    box.value = text
    box.setAttribute('readonly', '')
    box.style.position = 'fixed'
    box.style.opacity = '0'
    document.body.appendChild(box)
    box.select()
    let ok = false
    try {
        ok = document.execCommand('copy')
    } catch {
        ok = false
    }
    box.remove()
    return ok
}

export default CopyButton
