import type { DashboardSummary } from '../types/api'
import { api } from './client'

export async function getDashboardSummary(): Promise<DashboardSummary> {
    const response = await api.get<DashboardSummary>('/dashboard/summary')
    return response.data
}