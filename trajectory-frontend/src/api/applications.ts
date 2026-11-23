import type { ApplicationStatus, ApplicationSummary, PageResponse } from '../types/api'
import { api } from './client'

export type ApplicationListQuery = {
    search?: string
    statuses?: ApplicationStatus[]
    sort?: string
    page?: number
    size?: number
}

export async function listApplications(
    query: ApplicationListQuery,
    signal?: AbortSignal,
): Promise<PageResponse<ApplicationSummary>> {
    const response = await api.get<PageResponse<ApplicationSummary>>('/applications', {
        params: {
            search: query.search || undefined,
            status: query.statuses?.length ? query.statuses : undefined,
            sort: query.sort,
            page: query.page,
            size: query.size,
        },
        // Send ?status=APPLIED&status=INTERVIEW (what Spring expects), not status[]=...
        paramsSerializer: { indexes: null },
        signal,
    })
    return response.data
}