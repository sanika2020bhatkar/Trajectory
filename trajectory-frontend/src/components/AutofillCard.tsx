import { useId, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { autofill } from '../api/autofill'
import { toErrorResponse } from '../api/client'
import type { AutofillResponse } from '../types/api'
import { inputClass } from './Field'

type Mode = 'link' | 'text'

// What the form did with the suggestions: which fields it filled, and which it kept as typed (BR-16).
export type AutofillOutcome = { filled: string[]; kept: string[] }

type AutofillCardProps = {
    // Called with the backend's suggestions; the form fills its empty fields and says what it did.
    onSuggestions: (response: AutofillResponse) => AutofillOutcome
}

const MAX_TEXT = 20000

// "Company, Job title and Location"
function listOf(names: string[]) {
    if (names.length <= 1) return names.join('')
    return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

function summary(outcome: AutofillOutcome) {
    const parts: string[] = []
    if (outcome.filled.length > 0) {
        parts.push(`Filled ${listOf(outcome.filled)}.`)
    } else {
        parts.push('Nothing new to fill.')
    }
    if (outcome.kept.length > 0) {
        parts.push(`Kept what you typed in ${listOf(outcome.kept)}.`)
    }
    return parts.join(' ')
}

// Auto-fill on the new application form (FR-AUTO-01–07): a job link or a pasted job description.
// The card only asks the backend; the form fills the fields, so typed values are never changed.
function AutofillCard({ onSuggestions }: AutofillCardProps) {
    const [mode, setMode] = useState<Mode>('link')
    const [link, setLink] = useState('')
    const [text, setText] = useState('')
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [result, setResult] = useState<{ response: AutofillResponse; outcome: AutofillOutcome } | null>(null)
    const [fillsLeft, setFillsLeft] = useState<number | null>(null)
    const inputId = useId()
    const errorId = useId()

    const value = mode === 'link' ? link : text
    const limitReached = mode === 'link' && fillsLeft === 0

    const switchTo = (next: Mode) => {
        setMode(next)
        setError(null)
    }

    const run = async () => {
        if (busy) return
        const input = value.trim()
        if (!input) {
            setError(mode === 'link' ? 'Paste a job link first.' : 'Paste the job description first.')
            return
        }
        setBusy(true)
        setError(null)
        try {
            const response = await autofill(mode === 'link' ? { url: input } : { text: input })
            setFillsLeft(response.linkFillsLeftToday)
            setResult({ response, outcome: onSuggestions(response) })
        } catch (caught) {
            const apiError = toErrorResponse(caught)
            if (apiError.code === 'AUTOFILL_LIMIT_REACHED') {
                setFillsLeft(0)
            }
            setError(apiError.fieldErrors[0]?.message ?? apiError.message)
        } finally {
            setBusy(false)
        }
    }

    // The card sits inside the form: Enter in the link box auto-fills instead of saving the application.
    const onLinkKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
            event.preventDefault()
            void run()
        }
    }

    const tabClass = (active: boolean) =>
        `h-9 flex-1 rounded-[0.5rem] px-3 text-sm font-semibold transition-colors sm:flex-none ${
            active ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
        }`

    const notReadable = result?.response.method === 'NOT_READABLE'

    return (
        <section aria-labelledby={`${inputId}-title`} className="flex flex-col gap-3.5 rounded-panel border border-accent-line bg-surface p-[1.375rem]">
            <div className="flex flex-col gap-1">
                <h2 id={`${inputId}-title`} className="text-[0.9375rem] font-semibold">
                    Auto-fill
                </h2>
                <p className="text-[0.8125rem] text-muted">
                    Fill the form from a job link or a pasted job description. Only empty fields are filled, and
                    nothing is saved until you add the application.
                </p>
            </div>

            <div role="group" aria-label="Auto-fill from" className="flex gap-1 self-stretch rounded-[0.625rem] bg-surface-2 p-1 sm:self-start">
                <button type="button" aria-pressed={mode === 'link'} onClick={() => switchTo('link')} className={tabClass(mode === 'link')}>
                    Job link
                </button>
                <button type="button" aria-pressed={mode === 'text'} onClick={() => switchTo('text')} className={tabClass(mode === 'text')}>
                    Paste text
                </button>
            </div>

            <div className="flex flex-col gap-1.5">
                <label htmlFor={inputId} className="text-[0.8125rem] font-semibold">
                    {mode === 'link' ? 'Job link' : 'Job post text'}
                </label>
                {mode === 'link' ? (
                    <input
                        id={inputId}
                        type="text"
                        inputMode="url"
                        autoComplete="off"
                        spellCheck={false}
                        placeholder="https://careers.company.com/jobs/123"
                        value={link}
                        onChange={(event) => setLink(event.target.value)}
                        onKeyDown={onLinkKeyDown}
                        maxLength={2000}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? errorId : undefined}
                        className={inputClass}
                    />
                ) : (
                    <textarea
                        id={inputId}
                        rows={5}
                        placeholder="Paste the whole job post, from the title down"
                        value={text}
                        onChange={(event) => setText(event.target.value)}
                        maxLength={MAX_TEXT}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? errorId : undefined}
                        className={`${inputClass} h-auto py-2.5 leading-normal`}
                    />
                )}
                <span className="text-[0.8125rem] text-muted">
                    {mode === 'link'
                        ? 'Works best with company career pages. LinkedIn and Naukri need a login, so paste their text instead.'
                        : 'Works with text copied from LinkedIn, Naukri, Indeed, Internshala or a message.'}
                </span>
                {error && (
                    <span id={errorId} role="alert" className="text-[0.8125rem] font-medium text-accent-text">
                        {error}
                    </span>
                )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
                <button
                    type="button"
                    onClick={() => void run()}
                    disabled={busy || limitReached}
                    className="h-10 rounded-[0.625rem] bg-button px-4 text-sm font-semibold text-on-button disabled:opacity-60"
                >
                    {busy ? (mode === 'link' ? 'Reading the page…' : 'Reading…') : 'Auto-fill'}
                </button>
                {mode === 'link' && (
                    <span className="text-[0.8125rem] text-muted">
                        {fillsLeft === null
                            ? '10 link fills a day'
                            : `${fillsLeft} link ${fillsLeft === 1 ? 'fill' : 'fills'} left today`}
                    </span>
                )}
            </div>

            {/* What happened, read out by screen readers too. */}
            <div aria-live="polite">
                {result && (
                    <div className="flex flex-col gap-2 rounded-[0.625rem] bg-surface-2 px-4 py-3 text-sm">
                        <p className="font-semibold">{summary(result.outcome)}</p>
                        {result.response.notes.length > 0 && (
                            <ul className="flex flex-col gap-1 text-[0.8125rem] text-ink-soft">
                                {result.response.notes.map((note) => (
                                    <li key={note} className="flex gap-2">
                                        <span aria-hidden="true" className="text-accent">•</span>
                                        <span>{note}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                        {notReadable && mode === 'link' && (
                            <button
                                type="button"
                                onClick={() => switchTo('text')}
                                className="inline-flex h-9 items-center self-start rounded-[0.625rem] border border-line-strong bg-surface px-3.5 text-[0.8125rem] font-semibold hover:bg-page"
                            >
                                Paste text instead
                            </button>
                        )}
                    </div>
                )}
            </div>
        </section>
    )
}

export default AutofillCard
