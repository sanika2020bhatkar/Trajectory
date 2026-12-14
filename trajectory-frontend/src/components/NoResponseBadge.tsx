// A grey pill for applications still at Applied 21 or more days after applying (BR-23).
// It is a flag, not a status: it goes away as soon as the status changes.
function NoResponseBadge() {
    return (
        <span
            title="Still at Applied 3 weeks after you applied"
            className="inline-flex shrink-0 items-center rounded-full bg-idle-soft px-2.5 py-1 text-[0.75rem] font-semibold whitespace-nowrap text-idle-ink"
        >
            No response
        </span>
    )
}

export default NoResponseBadge
