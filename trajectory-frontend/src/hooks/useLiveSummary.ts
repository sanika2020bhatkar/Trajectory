import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router'
import { toErrorResponse } from '../api/client'
import { getDashboardSummary } from '../api/dashboard'
import { listResumes } from '../api/resumes'
import type { ApplicationStatus, DashboardSummary } from '../types/api'

export type LiveSummary = {
    summary: DashboardSummary | null // null until the first load finishes
    resumeCount: number | null
    error: string | null
    countOf: (status: ApplicationStatus) => number
    reload: () => void // load the numbers again, e.g. after a follow-up is done
}

// The numbers shown around the app (sidebar counts, dashboard, Applications header and chips).
// Layout loads them once and again on every page change, so they stay up to date after
// adding, editing or deleting. The old numbers stay on screen while the new ones load.
export function useLiveSummaryLoader(pathname: string): LiveSummary {
    const [summary, setSummary] = useState<DashboardSummary | null>(null)
    const [resumeCount, setResumeCount] = useState<number | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [version, setVersion] = useState(0)

    useEffect(() => {
        let ignore = false
        getDashboardSummary()
            .then((data) => {
                if (ignore) return
                setSummary(data)
                setError(null)
            })
            .catch((err) => {
                if (!ignore) setError(toErrorResponse(err).message)
            })
        listResumes()
            .then((resumes) => {
                if (!ignore) setResumeCount(resumes.length)
            })
            .catch(() => {
                // The sidebar just leaves the resume count out.
            })
        return () => {
            ignore = true
        }
    }, [pathname, version])

    const countOf = (status: ApplicationStatus) =>
        summary?.statusDistribution.find((entry) => entry.status === status)?.count ?? 0

    const reload = () => setVersion((current) => current + 1)

    return { summary, resumeCount, error, countOf, reload }
}

// For pages inside Layout: read the numbers Layout loaded (React Router's "outlet context").
export function useLiveSummary(): LiveSummary {
    return useOutletContext<LiveSummary>()
}
