import type { ApplicationStatus } from '../types/api'

// The colours of each status, from the designs: a soft background, a darker text colour (ink)
// and a strong dot. Used by the status badge, the company squares and the dashboard pipeline.
// Full class names on purpose: Tailwind only finds classes written out in full.
export const STATUS_STYLE: Record<ApplicationStatus, { soft: string; ink: string; dot: string }> = {
    SAVED: { soft: 'bg-idle-soft', ink: 'text-idle-ink', dot: 'bg-idle' },
    APPLIED: { soft: 'bg-blue-soft', ink: 'text-blue-ink', dot: 'bg-blue' },
    IN_PROGRESS: { soft: 'bg-amber-soft', ink: 'text-amber-ink', dot: 'bg-amber' },
    INTERVIEW: { soft: 'bg-violet-soft', ink: 'text-violet-ink', dot: 'bg-violet' },
    OFFER_RECEIVED: { soft: 'bg-green-soft', ink: 'text-green-ink', dot: 'bg-green' },
    HIRED: { soft: 'bg-green-soft', ink: 'text-green-ink', dot: 'bg-green' },
    NOT_SELECTED: { soft: 'bg-red-soft', ink: 'text-red-ink', dot: 'bg-red' },
    WITHDRAWN: { soft: 'bg-idle-soft', ink: 'text-idle-ink', dot: 'bg-idle' },
}
