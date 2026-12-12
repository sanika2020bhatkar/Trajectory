type PaginationProps = {
    page: number // 0-based, as in the API
    totalPages: number
    totalElements: number
    size: number
    onChange: (page: number) => void
}

const box = 'flex h-[2.375rem] min-w-[2.375rem] items-center justify-center rounded-lg px-3 text-[0.8125rem]'

// "Showing 1–10 of 24" with page numbers and Previous / Next, as in the design.
function Pagination({ page, totalPages, totalElements, size, onChange }: PaginationProps) {
    const first = page * size + 1
    const last = Math.min((page + 1) * size, totalElements)

    // Up to 5 page numbers around the current page.
    const start = Math.max(0, Math.min(page - 2, totalPages - 5))
    const numbers = Array.from({ length: Math.min(5, totalPages) }, (_, i) => start + i)

    return (
        <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 text-[0.8125rem] text-muted">
            <span>
                Showing {first}–{last} of {totalElements}
            </span>
            {totalPages > 1 && (
                <div className="flex gap-1.5">
                    {page > 0 && (
                        <button type="button" onClick={() => onChange(page - 1)} className={`${box} border border-line-strong bg-surface text-ink`}>
                            Previous
                        </button>
                    )}
                    {numbers.map((number) => (
                        <button
                            key={number}
                            type="button"
                            onClick={() => onChange(number)}
                            aria-current={number === page ? 'page' : undefined}
                            aria-label={`Page ${number + 1}`}
                            className={`${box} border ${
                                number === page
                                    ? 'border-line-strong bg-surface font-semibold text-ink'
                                    : 'border-transparent text-ink-soft hover:bg-surface'
                            }`}
                        >
                            {number + 1}
                        </button>
                    ))}
                    {page < totalPages - 1 && (
                        <button type="button" onClick={() => onChange(page + 1)} className={`${box} border border-line-strong bg-surface text-ink`}>
                            Next
                        </button>
                    )}
                </div>
            )}
        </nav>
    )
}

export default Pagination
