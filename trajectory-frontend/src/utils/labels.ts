import type { ApplicationStatus, EmploymentType, JobSource, WorkMode } from '../types/api'

// Pipeline order (SRS 9.1). Used for filter chips and charts.
export const STATUSES: ApplicationStatus[] = [
    'SAVED',
    'APPLIED',
    'IN_PROGRESS',
    'INTERVIEW',
    'OFFER_RECEIVED',
    'HIRED',
    'NOT_SELECTED',
    'WITHDRAWN',
]

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
    SAVED: 'Saved',
    APPLIED: 'Applied',
    IN_PROGRESS: 'In progress',
    INTERVIEW: 'Interview',
    OFFER_RECEIVED: 'Offer received',
    HIRED: 'Hired',
    NOT_SELECTED: 'Not selected',
    WITHDRAWN: 'Withdrawn',
}

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
    ONSITE: 'On-site',
    HYBRID: 'Hybrid',
    REMOTE: 'Remote',
}

export const JOB_SOURCE_LABELS: Record<JobSource, string> = {
    LINKEDIN: 'LinkedIn',
    NAUKRI: 'Naukri',
    COMPANY_WEBSITE: 'Company website',
    REFERRAL: 'Referral',
    INDEED: 'Indeed',
    OTHER: 'Other',
}

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
    FULL_TIME: 'Full-time',
    PART_TIME: 'Part-time',
    INTERNSHIP: 'Internship',
    CONTRACT: 'Contract',
}

// "2026-10-28" -> "28 Oct 2026". Built from the parts so the time zone can't shift the day.
export function formatDate(isoDate: string): string {
    const [year, month, day] = isoDate.split('-').map(Number)
    return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    })
}

export function todayIso(): string {
    const now = new Date()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    return `${now.getFullYear()}-${month}-${day}`
}

// "2026-11-04T10:15:00Z" -> "4 Nov 2026, 3:45 pm" in the viewer's own time zone.
export function formatDateTime(isoTimestamp: string): string {
    return new Date(isoTimestamp).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    })
}