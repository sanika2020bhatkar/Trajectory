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
    INDEED: 'Indeed',
    INTERNSHALA: 'Internshala',
    GLASSDOOR: 'Glassdoor',
    WELLFOUND: 'Wellfound (AngelList)',
    INSTAHYRE: 'Instahyre',
    FOUNDIT: 'Foundit (Monster)',
    CUTSHORT: 'Cutshort',
    COMPANY_WEBSITE: 'Company website',
    REFERRAL: 'Referral',
    RECRUITER: 'Recruiter reached out',
    CAMPUS_PLACEMENT: 'Campus placement',
    JOB_FAIR: 'Job fair',
    HACKATHON: 'Hackathon',
    WHATSAPP_GROUP: 'WhatsApp group',
    TELEGRAM_GROUP: 'Telegram group',
    X_TWITTER: 'X (Twitter)',
    COMMUNITY: 'Discord or Slack community',
    OTHER: 'Other',
}

// How "Where you found it" groups its options (FR-APP-13). Other comes last, on its own.
export const JOB_SOURCE_GROUPS: { label: string; sources: JobSource[] }[] = [
    {
        label: 'Job portals',
        sources: ['LINKEDIN', 'NAUKRI', 'INDEED', 'INTERNSHALA', 'GLASSDOOR', 'WELLFOUND', 'INSTAHYRE', 'FOUNDIT', 'CUTSHORT'],
    },
    { label: 'Direct', sources: ['COMPANY_WEBSITE', 'REFERRAL', 'RECRUITER'] },
    { label: 'Campus and events', sources: ['CAMPUS_PLACEMENT', 'JOB_FAIR', 'HACKATHON'] },
    { label: 'Social and communities', sources: ['WHATSAPP_GROUP', 'TELEGRAM_GROUP', 'X_TWITTER', 'COMMUNITY'] },
]

// "Other: Alumni newsletter", "LinkedIn", or '' when none was chosen.
export function jobSourceText(source: JobSource | null, otherText: string | null): string {
    if (!source) return ''
    if (source === 'OTHER' && otherText) return `Other: ${otherText}`
    return JOB_SOURCE_LABELS[source]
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
// 184320 -> "180 KB", 1887436 -> "1.8 MB"
export function formatBytes(bytes: number): string {
    if (bytes < 1024 * 1024) {
        return `${Math.max(1, Math.round(bytes / 1024))} KB`
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

// "2026-12-01T09:30:00Z" -> "1 Dec 2026" in the viewer's own time zone.
export function formatShortDate(isoTimestamp: string): string {
    return new Date(isoTimestamp).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    })
}

// 1 -> "1 application", 3 -> "3 applications"
export function plural(count: number, word: string): string {
    return `${count} ${word}${count === 1 ? '' : 's'}`
}

// "2026-11-28" -> "28 Nov" (the year is added when it isn't this year).
export function formatDayMonth(isoDate: string): string {
    const [year, month, day] = isoDate.split('-').map(Number)
    const date = new Date(year, month - 1, day)
    return date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        ...(year !== new Date().getFullYear() && { year: 'numeric' }),
    })
}

// How long ago something happened: "Just now", "5 minutes ago", "2 hours ago", "Yesterday", "10 Dec".
export function formatRelative(isoTimestamp: string, now = new Date()): string {
    const then = new Date(isoTimestamp)
    const minutes = Math.floor((now.getTime() - then.getTime()) / 60000)
    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${plural(minutes, 'minute')} ago`
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    if (then >= startOfToday) return `${plural(Math.floor(minutes / 60), 'hour')} ago`
    const startOfYesterday = new Date(startOfToday.getTime() - 86400000)
    if (then >= startOfYesterday) return 'Yesterday'
    return then.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        ...(then.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
    })
}

// "Sanika Bhatkar" -> "SB", "Sanika" -> "S"
export function initials(fullName: string): string {
    const words = fullName.trim().split(/\s+/).filter(Boolean)
    const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : (words[0]?.[0] ?? '')
    return letters.toUpperCase()
}

// "2026-03" -> "Mar 2026" (project and experience dates are months, BR-21).
export function formatMonth(isoMonth: string): string {
    const [year, month] = isoMonth.split('-').map(Number)
    return new Date(year, month - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
}

// This month as "2026-12", in the viewer's own time zone.
export function currentMonthIso(): string {
    return todayIso().slice(0, 7)
}

// "2023-08-01" -> "01/08/2023", the day-first format most Indian application forms ask for.
export function formatDateDmy(isoDate: string): string {
    const [year, month, day] = isoDate.split('-')
    return `${day}/${month}/${year}`
}

// Today plus some days, as "2026-12-21" (for "Remind in a week").
export function addDaysIso(days: number): string {
    const date = new Date()
    date.setDate(date.getDate() + days)
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${date.getFullYear()}-${month}-${day}`
}

// How many days from today to a date: 0 today, -3 three days ago, 5 in five days.
export function daysFromToday(isoDate: string): number {
    const [year, month, day] = isoDate.split('-').map(Number)
    const [ty, tm, td] = todayIso().split('-').map(Number)
    return Math.round((Date.UTC(year, month - 1, day) - Date.UTC(ty, tm - 1, td)) / 86400000)
}

// A follow-up date in words: "3 days overdue", "Due today", "Tomorrow", "In 5 days".
export function followUpText(isoDate: string): string {
    const days = daysFromToday(isoDate)
    if (days < 0) return `${plural(-days, 'day')} overdue`
    if (days === 0) return 'Due today'
    if (days === 1) return 'Tomorrow'
    return `In ${plural(days, 'day')}`
}
