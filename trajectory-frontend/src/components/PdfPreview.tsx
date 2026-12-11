import { useEffect, useState } from 'react'
import { fetchResumeFile, toFileErrorResponse } from '../api/resumes'

type PdfPreviewProps = {
    resumeId: number
    versionId: number
    filename: string
    title?: string
}

type Loaded = { versionId: number; url: string } | { versionId: number; error: string }

// Shows a resume PDF inside the page. The file needs the login token, so we download it
// with Axios, turn it into a temporary browser address (a "blob URL") and show that.
function PdfPreview({ resumeId, versionId, filename, title }: PdfPreviewProps) {
    const [loaded, setLoaded] = useState<Loaded | null>(null)

    useEffect(() => {
        let ignore = false
        let url: string | null = null
        fetchResumeFile(resumeId, versionId)
            .then((blob) => {
                if (ignore) return
                url = URL.createObjectURL(blob)
                setLoaded({ versionId, url })
            })
            .catch(async (err) => {
                const message = (await toFileErrorResponse(err)).message
                if (!ignore) setLoaded({ versionId, error: message })
            })
        return () => {
            ignore = true
            // Free the browser's copy of the file when we're done with it.
            if (url) URL.revokeObjectURL(url)
        }
    }, [resumeId, versionId])

    // Only use a result that belongs to the version being shown right now.
    const current = loaded?.versionId === versionId ? loaded : null

    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 flex-col">
                    {title && <span className="text-sm font-medium text-muted">{title}</span>}
                    <span className="truncate font-semibold">{filename}</span>
                </div>
                {current && 'url' in current && (
                    <div className="flex gap-2">
                        <a
                            href={current.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-10 items-center rounded-full border border-line-strong px-4 text-sm font-medium hover:bg-surface-2"
                        >
                            Open ↗
                        </a>
                        <a
                            href={current.url}
                            download={filename}
                            className="inline-flex h-10 items-center rounded-full border border-line-strong px-4 text-sm font-medium hover:bg-surface-2"
                        >
                            Download
                        </a>
                    </div>
                )}
            </div>

            <div className="h-[60vh] min-h-[20rem] overflow-hidden lg:h-[70vh] lg:min-h-[24rem] rounded-2xl border border-line bg-surface-2">
                {!current && (
                    <div className="flex h-full animate-pulse items-center justify-center text-muted">Loading preview…</div>
                )}
                {current && 'error' in current && (
                    <div className="flex h-full items-center justify-center p-6 text-center font-medium text-accent-text">
                        {current.error}
                    </div>
                )}
                {current && 'url' in current && (
                    <object data={current.url} type="application/pdf" aria-label={`Preview of ${filename}`} className="h-full w-full">
                        {/* Shown by browsers that can't display PDFs inside a page (many phones). */}
                        <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-muted">
                            <p>This browser can't show the PDF here.</p>
                            <p>Use <strong className="text-ink">Open</strong> or <strong className="text-ink">Download</strong> above.</p>
                        </div>
                    </object>
                )}
            </div>
        </div>
    )
}

export default PdfPreview
