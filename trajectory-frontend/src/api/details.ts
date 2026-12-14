import type { QuickDetail, QuickDetailRequest } from '../types/api'
import { api } from './client'

// My Details (api-design.md section 10). The limit is from BR-16; the backend checks it too.
export const MAX_PER_SECTION = 50

// ---- Quick details (10.1) ----

export async function listQuickDetails(): Promise<QuickDetail[]> {
    const response = await api.get<QuickDetail[]>('/details/quick')
    return response.data
}

export async function createQuickDetail(request: QuickDetailRequest): Promise<QuickDetail> {
    const response = await api.post<QuickDetail>('/details/quick', request)
    return response.data
}

export async function updateQuickDetail(id: number, request: QuickDetailRequest): Promise<QuickDetail> {
    const response = await api.put<QuickDetail>(`/details/quick/${id}`, request)
    return response.data
}

export async function deleteQuickDetail(id: number): Promise<void> {
    await api.delete(`/details/quick/${id}`)
}

// Saves a new order: every quick detail's id, first to last.
export async function reorderQuickDetails(ids: number[]): Promise<QuickDetail[]> {
    const response = await api.put<QuickDetail[]>('/details/quick/order', { ids })
    return response.data
}
