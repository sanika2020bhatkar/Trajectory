import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { toFileErrorResponse } from '../api/resumes'

type FilePreviewProps = {
    fileKey: string // changes whenever a different file should be shown
    load: () => Promise<Blob>
    filename: string
    contentType: string
}

type Loaded = { key: string; url: string } | { key: string; error: string }

// Shows a PDF or an image inside the page (v1.5, certificates). The file needs the login token,
// so it is downloaded with Axios and shown from a temporary browser address (a "blob URL").
function FilePreview({ fileKey, load, filename, contentType }: FilePreviewProps) {
    const [loaded, setLoaded] = useState<Loaded | null>(null)
    // Always call the newest `load`, without reloading the file each time the page redraws.
    const loadRef = useRef(load)
    useLayoutEffect(() => {
        loadRef.current = load
    })

    useEffect(() => {
        let ignore = false
        let url: string | null = null
        loadRef
            .current()
            .then((blob) => {
                if (ignore) return
                url = URL.createObjectURL(blob)
                setLoaded({ key: fileKey, url })
            })
            .catch(async (error) => {
                const message = (await toFileErrorResponse(error)).message
                if (!ignore) setLoaded({ key: fileKey, error: message })
            })
        return () => {
            ignore = true
            // Free the browser's copy of the file when we're done with it.
            if (url) URL.revokeObjectURL(url)
        }
    }, [fileKey])

    // Only use a result that belongs to the file being shown right now.
    const current = loaded?.key === fileKey ? loaded : null
    const isImage = contentType.startsWith('image/')

    return (
        <div className="flex flex-col gap-3">
            {current && 'url' in current && (
                <div className="flex flex-wrap gap-4 text-[0.8125rem] font-semibold text-accent-text">
                    <a href={current.url} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center hover:underline">
                        Open ↗
                    </a>
                    <a href={current.url} download={filename} className="inline-flex h-10 items-center hover:underline">
                        Download
                    </a>
                </div>
            )}

            <div
                className={`overflow-hidden rounded-[0.625rem] border border-line bg-surface-2 ${
                    isImage ? 'flex min-h-[12rem] items-center justify-center' : 'h-[60vh] min-h-[20rem]'
                }`}
            >
                {!current && <div className="flex h-full min-h-[12rem] w-full animate-pulse items-center justify-center text-muted">Loading preview…</div>}
                {current && 'error' in current && (
                    <div className="flex h-full min-h-[12rem] items-center justify-center p-6 text-center font-medium text-accent-text">
                        {current.error}
                    </div>
                )}
                {current && 'url' in current && isImage && (
                    <img src={current.url} alt={`Preview of ${filename}`} className="max-h-[60vh] w-auto max-w-full object-contain" />
                )}
                {current && 'url' in current && !isImage && (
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

export default FilePreview
