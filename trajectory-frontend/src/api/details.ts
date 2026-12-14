import type {
    Certification,
    CertificationRequest,
    Education,
    EducationRequest,
    Experience,
    ExperienceRequest,
    Project,
    ProjectRequest,
    QuickDetail,
    QuickDetailRequest,
} from '../types/api'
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

// ---- Certifications (10.2) ----

// BR-17: one PDF, JPG or PNG of at most 2 MB. The backend checks the real content too.
export const MAX_CERTIFICATE_BYTES = 2 * 1024 * 1024
export const CERTIFICATE_ACCEPT = 'application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png'

// Quick checks in the browser, so the user doesn't wait for an upload that will be refused.
export function checkCertificateFile(file: File): string | null {
    const name = file.name.toLowerCase()
    const allowed =
        ['application/pdf', 'image/jpeg', 'image/png'].includes(file.type) ||
        ['.pdf', '.jpg', '.jpeg', '.png'].some((ending) => name.endsWith(ending))
    if (!allowed) return 'Only PDF, JPG and PNG files are accepted.'
    if (file.size === 0) return 'This file is empty.'
    if (file.size > MAX_CERTIFICATE_BYTES) return 'The file is larger than 2 MB. Try exporting or compressing it.'
    return null
}

export async function listCertifications(): Promise<Certification[]> {
    const response = await api.get<Certification[]>('/details/certifications')
    return response.data
}

export async function createCertification(request: CertificationRequest): Promise<Certification> {
    const response = await api.post<Certification>('/details/certifications', request)
    return response.data
}

export async function updateCertification(id: number, request: CertificationRequest): Promise<Certification> {
    const response = await api.put<Certification>(`/details/certifications/${id}`, request)
    return response.data
}

export async function deleteCertification(id: number): Promise<void> {
    await api.delete(`/details/certifications/${id}`)
}

// Attaches a file, replacing any earlier one.
export async function uploadCertificationFile(id: number, file: File): Promise<Certification> {
    const form = new FormData()
    form.append('file', file)
    const response = await api.put<Certification>(`/details/certifications/${id}/file`, form)
    return response.data
}

export async function removeCertificationFile(id: number): Promise<Certification> {
    const response = await api.delete<Certification>(`/details/certifications/${id}/file`)
    return response.data
}

// The file itself. It needs the login token, so it's fetched here rather than opened as a plain link.
export async function fetchCertificationFile(id: number): Promise<Blob> {
    const response = await api.get<Blob>(`/details/certifications/${id}/file`, { responseType: 'blob' })
    return response.data
}

// ---- Projects (10.3) ----

export async function listProjects(): Promise<Project[]> {
    const response = await api.get<Project[]>('/details/projects')
    return response.data
}

export async function createProject(request: ProjectRequest): Promise<Project> {
    const response = await api.post<Project>('/details/projects', request)
    return response.data
}

export async function updateProject(id: number, request: ProjectRequest): Promise<Project> {
    const response = await api.put<Project>(`/details/projects/${id}`, request)
    return response.data
}

export async function deleteProject(id: number): Promise<void> {
    await api.delete(`/details/projects/${id}`)
}

// ---- Experience (10.4) ----

export async function listExperience(): Promise<Experience[]> {
    const response = await api.get<Experience[]>('/details/experience')
    return response.data
}

export async function createExperience(request: ExperienceRequest): Promise<Experience> {
    const response = await api.post<Experience>('/details/experience', request)
    return response.data
}

export async function updateExperience(id: number, request: ExperienceRequest): Promise<Experience> {
    const response = await api.put<Experience>(`/details/experience/${id}`, request)
    return response.data
}

export async function deleteExperience(id: number): Promise<void> {
    await api.delete(`/details/experience/${id}`)
}

// ---- Education (10.5) ----

export async function listEducation(): Promise<Education[]> {
    const response = await api.get<Education[]>('/details/education')
    return response.data
}

export async function createEducation(request: EducationRequest): Promise<Education> {
    const response = await api.post<Education>('/details/education', request)
    return response.data
}

export async function updateEducation(id: number, request: EducationRequest): Promise<Education> {
    const response = await api.put<Education>(`/details/education/${id}`, request)
    return response.data
}

export async function deleteEducation(id: number): Promise<void> {
    await api.delete(`/details/education/${id}`)
}
