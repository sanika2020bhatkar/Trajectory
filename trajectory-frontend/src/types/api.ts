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