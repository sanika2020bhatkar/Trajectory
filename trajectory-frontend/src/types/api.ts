// TypeScript shapes that match the JSON from the backend (api-design.md section 3).

export type UserResponse = {
    id: number
    fullName: string
    email: string
    createdAt: string
}

export type LoginResponse = {
    accessToken: string
    tokenType: string
    expiresIn: number
    user: UserResponse
}

export type FieldError = {
    field: string
    message: string
}

export type ErrorResponse = {
    timestamp: string
    status: number
    error: string
    code: string
    message: string
    path: string
    fieldErrors: FieldError[]
}

// ---------- Job applications ----------

export type ApplicationStatus =
    | 'SAVED'
    | 'APPLIED'
    | 'IN_PROGRESS'
    | 'INTERVIEW'
    | 'OFFER_RECEIVED'
    | 'HIRED'
    | 'NOT_SELECTED'
    | 'WITHDRAWN'

export type WorkMode = 'ONSITE' | 'HYBRID' | 'REMOTE'

export type JobSource = 'LINKEDIN' | 'NAUKRI' | 'COMPANY_WEBSITE' | 'REFERRAL' | 'INDEED' | 'OTHER'

export type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'INTERNSHIP' | 'CONTRACT'

export type ApplicationSummary = {
    id: number
    companyName: string
    jobTitle: string
    location: string | null
    workMode: WorkMode | null
    jobSource: JobSource | null
    status: ApplicationStatus
    applicationDate: string | null
    updatedAt: string
}

export type PageResponse<T> = {
    content: T[]
    page: number
    size: number
    totalElements: number
    totalPages: number
    first: boolean
    last: boolean
}

export type ApplicationDetail = {
    id: number
    companyName: string
    jobTitle: string
    jobDescription: string | null
    jobUrl: string | null
    location: string | null
    workMode: WorkMode | null
    jobSource: JobSource | null
    employmentType: EmploymentType | null
    applicationDate: string | null
    status: ApplicationStatus
    allowedNextStatuses: ApplicationStatus[]
    notes: string | null
    resume: ResumeLink | null // null: none chosen yet, or it was deleted
    createdAt: string
    updatedAt: string
}

// Which resume version was sent for an application, e.g. "Tech Resume v3" (api-design.md 3.3).
export type ResumeLink = {
    resumeId: number
    resumeName: string
    versionId: number
    versionNumber: number
    originalFilename: string
}

// What the add and edit forms send. Edit ignores status (api-design.md 7.4).
export type ApplicationRequest = {
    companyName: string
    jobTitle: string
    jobDescription: string | null
    jobUrl: string | null
    location: string | null
    workMode: WorkMode | null
    jobSource: JobSource | null
    employmentType: EmploymentType | null
    applicationDate: string | null
    status?: ApplicationStatus
    notes: string | null
    resumeVersionId: number | null // required unless the status is Saved (BR-12)
}

export type HistoryEntry = {
    id: number
    fromStatus: ApplicationStatus | null
    toStatus: ApplicationStatus
    note: string | null
    changedAt: string
}

export type ChangeStatusRequest = {
    status: ApplicationStatus
    note: string | null
    applicationDate: string | null
    resumeVersionId?: number | null // used only for Saved -> Applied (FR-RES-11)
}

export type DashboardSummary = {
    counts: {
        total: number
        active: number
        interviews: number
        offers: number
        closed: number
    }
    statusDistribution: { status: ApplicationStatus; count: number }[]
    recentApplications: ApplicationSummary[]
}

export type UpdateProfileRequest = {
    fullName: string
}

export type ChangePasswordRequest = {
    currentPassword: string
    newPassword: string
    confirmNewPassword: string
}
export type ResumeVersion = {
    id: number
    versionNumber: number
    originalFilename: string
    sizeBytes: number
    uploadedAt: string
    applicationCount: number
}

export type Resume = {
    id: number
    name: string
    createdAt: string
    versions: ResumeVersion[] // newest first
}
