// Small components shared by the My Details tabs. (Class names and icon drawings are in styles.ts.)

// The reminder that ID numbers and passwords don't belong here (FR-DET-09, BR-20).
export function PrivacyNote() {
    return (
        <p className="flex gap-2.5 rounded-[0.625rem] border border-line bg-surface-2 px-4 py-3 text-[0.8125rem] text-ink-soft">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-px size-4 shrink-0">
                <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
            </svg>
            <span>
                Don't save government ID numbers (Aadhaar, PAN, passport, voter ID, driving licence) or passwords
                here. Trajectory refuses them to keep you safe.
            </span>
        </p>
    )
}

export function Icon({ d, small = false }: { d: string; small?: boolean }) {
    return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={small ? 'size-3.5' : 'size-[1.0625rem]'}>
            <path d={d} />
        </svg>
    )
}

export function PlusIcon({ small = false }: { small?: boolean }) {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" className={small ? 'size-3.5' : 'size-4'}>
            <path d="M12 5v14M5 12h14" />
        </svg>
    )
}
