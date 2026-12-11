import { isAxiosError } from 'axios'
import type { ErrorResponse, Resume } from '../types/api'
import { api, toErrorResponse } from './client'

// Limits from the SRS (BR-10, BR-11). The backend checks them too; these give faster feedback.
export const MAX_RESUMES = 10
export const MAX_VERSIONS = 10
export const MAX_RESUME_BYTES = 2 * 1024 * 1024

// The version to pre-select when the user hasn't chosen one: the latest version of the resume
// uploaded or updated most recently (the list comes newest first). With one resume, that's the one.
export function suggestedVersionId(resumes: Resume[]): number | null {
    return resumes[0]?.versions[0]?.id ?? null
}

export async function listResumes(): Promise<Resume[]> {
    const response = await api.get<Resume[]>('/resumes')
    return response.data
}

// Files travel as multipart/form-data: a "parcel" with one labelled part per field.
// Axios sees the FormData and sets the right Content-Type (with its boundary) by itself.
export async function createResume(name: string, file: File): Promise<Resume> {
    const form = new FormData()
    form.append('name', name)
    form.append('file', file)
    const response = await api.post<Resume>('/resumes', form)
    return response.data
}

export async function addResumeVersion(resumeId: number, file: File): Promise<Resume> {
    const form = new FormData()
    form.append('file', file)
    const response = await api.post<Resume>(`/resumes/${resumeId}/versions`, form)
    return response.data
}

export async function renameResume(resumeId: number, name: string): Promise<Resume> {
    const response = await api.put<Resume>(`/resumes/${resumeId}`, { name })
    return response.data
}

export async function deleteResume(resumeId: number): Promise<void> {
    await api.delete(`/resumes/${resumeId}`)
}

export async function deleteResumeVersion(resumeId: number, versionId: number): Promise<void> {
    await api.delete(`/resumes/${resumeId}/versions/${versionId}`)
}

// The PDF itself. It needs the login token, so it's fetched here rather than opened as a plain link.
export async function fetchResumeFile(resumeId: number, versionId: number): Promise<Blob> {
    const response = await api.get<Blob>(`/resumes/${resumeId}/versions/${versionId}/file`, {
        responseType: 'blob',
    })
    return response.data
}

// When a file download fails, the error JSON arrives as a Blob too, so read it before using it.
export async function toFileErrorResponse(error: unknown): Promise<ErrorResponse> {
    if (isAxiosError(error) && error.response?.data instanceof Blob) {
        try {
            const body = JSON.parse(await error.response.data.text()) as ErrorResponse
            if (body.code) return body
        } catch {
            // not JSON: fall through to the generic message
        }
    }
    return toErrorResponse(error)
}
