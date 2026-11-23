type PaginationProps = {
    page: number
    totalPages: number
    onChange: (page: number) => void
}

// Pages are 0-based in the API and shown 1-based to people.
function Pagination({ page, totalPages, onChange }: PaginationProps) {
    if (totalPages <= 1) {
        return null
    }

    const buttonClass =
        'h-11 rounded-full border border-line-strong px-5 font-medium disabled:cursor-not-allowed disabled:opacity-40'

    return (
        <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-4">
            <button type="button" className={buttonClass} disabled={page === 0} onClick={() => onChange(page - 1)}>
                ← Previous
            </button>
            <span className="text-muted">
        Page <strong className="text-ink">{page + 1}</strong> of {totalPages}
      </span>
            <button
                type="button"
                className={buttonClass}
                disabled={page >= totalPages - 1}
                onClick={() => onChange(page + 1)}
            >
                Next →
            </button>
        </nav>
    )
}

export default Pagination