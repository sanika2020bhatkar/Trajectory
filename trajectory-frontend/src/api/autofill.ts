import type { AutofillRequest, AutofillResponse } from '../types/api'
import { api } from './client'

// Reads a job link or pasted job description and suggests values for the form (api-design.md 10.1).
// Nothing is saved: the form decides which empty fields to fill.
export async function autofill(request: AutofillRequest): Promise<AutofillResponse> {
    const response = await api.post<AutofillResponse>('/autofill', request)
    return response.data
}
