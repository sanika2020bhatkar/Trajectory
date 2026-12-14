import type {
    ApplicationDetail,
    ApplicationRequest,
    ApplicationStatus,
    ApplicationSummary,
    ChangeStatusRequest,
    HistoryEntry,
    PageResponse,
} from '../types/api'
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

export async function getApplication(id: string): Promise<ApplicationDetail> {
    const response = await api.get<ApplicationDetail>(`/applications/${id}`)
    return response.data
}

export async function createApplication(
    request: ApplicationRequest,
    allowDuplicate = false,
): Promise<ApplicationDetail> {
    const response = await api.post<ApplicationDetail>('/applications', request, {
        params: allowDuplicate ? { allowDuplicate: true } : undefined,
    })
    return response.data
}

export async function updateApplication(id: string, request: ApplicationRequest): Promise<ApplicationDetail> {
    const response = await api.put<ApplicationDetail>(`/applications/${id}`, request)
    return response.data
}

export async function changeStatus(id: string, request: ChangeStatusRequest): Promise<ApplicationDetail> {
    const response = await api.patch<ApplicationDetail>(`/applications/${id}/status`, request)
    return response.data
}

// Set, move or clear (null) the follow-up date (api-design.md 7.9).
export async function setFollowUp(id: string | number, followUpDate: string | null): Promise<ApplicationDetail> {
    const response = await api.patch<ApplicationDetail>(`/applications/${id}/follow-up`, { followUpDate })
    return response.data
}

export async function getHistory(id: string): Promise<HistoryEntry[]> {
    const response = await api.get<HistoryEntry[]>(`/applications/${id}/history`)
    return response.data
}

// The user's own past locations, most recent first (api-design.md 7.8).
export async function listLocations(): Promise<string[]> {
    const response = await api.get<string[]>('/applications/locations')
    return response.data
}

export async function deleteApplication(id: string): Promise<void> {
    await api.delete(`/applications/${id}`)
}