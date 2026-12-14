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

// Where the job was found (api-design.md 3.5). Shown in groups by JOB_SOURCE_GROUPS.
export type JobSource =
    | 'LINKEDIN'
    | 'NAUKRI'
    | 'INDEED'
    | 'INTERNSHALA'
    | 'GLASSDOOR'
    | 'WELLFOUND'
    | 'INSTAHYRE'
    | 'FOUNDIT'
    | 'CUTSHORT'
    | 'COMPANY_WEBSITE'
    | 'REFERRAL'
    | 'RECRUITER'
    | 'CAMPUS_PLACEMENT'
    | 'JOB_FAIR'
    | 'HACKATHON'
    | 'WHATSAPP_GROUP'
    | 'TELEGRAM_GROUP'
    | 'X_TWITTER'
    | 'COMMUNITY'
    | 'OTHER'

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
    followUpDate: string | null // the day to check back (FR-APP-14)
    noResponse: boolean // still Applied 21+ days after applying (BR-23)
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
    jobSourceOther: string | null // the typed text when jobSource is OTHER (BR-15)
    employmentType: EmploymentType | null
    applicationDate: string | null
    followUpDate: string | null // the day to check back (FR-APP-14)
    noResponse: boolean // still Applied 21+ days after applying (BR-23)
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
    jobSourceOther: string | null // only kept when jobSource is OTHER (BR-15)
    employmentType: EmploymentType | null
    applicationDate: string | null
    status?: ApplicationStatus
    notes: string | null
    resumeVersionId: number | null // required unless the status is Saved (BR-12)
    followUpDate: string | null // optional (FR-APP-14)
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
        followUpsDue: number // how many are due in all (BR-22)
    }
    statusDistribution: { status: ApplicationStatus; count: number }[]
    recentApplications: ApplicationSummary[]
    followUpsDue: ApplicationSummary[] // up to 10, oldest date first (FR-DSH-07)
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

// v1.5 My Details
export type QuickDetail = {
    id: number
    label: string
    value: string
    position: number // 0 = first
}

export type QuickDetailRequest = {
    label: string
    value: string
}

export type ExpiryStatus = 'ACTIVE' | 'EXPIRES_SOON' | 'EXPIRED'

export type CertificationFile = {
    originalFilename: string
    contentType: string // application/pdf, image/jpeg or image/png
    sizeBytes: number
    uploadedAt: string
}

export type Certification = {
    id: number
    name: string
    provider: string | null
    credentialId: string | null
    credentialUrl: string | null
    issueDate: string | null // "2026-03-10"
    expiryDate: string | null // null = no expiry
    expiryStatus: ExpiryStatus | null // null when there is no expiry date
    file: CertificationFile | null
    createdAt: string
    updatedAt: string
}

export type CertificationRequest = {
    name: string
    provider: string | null
    credentialId: string | null
    credentialUrl: string | null
    issueDate: string | null
    expiryDate: string | null
}

export type Project = {
    id: number
    name: string
    description: string | null
    technologies: string | null
    projectUrl: string | null
    sourceUrl: string | null
    startMonth: string | null // "2026-03"
    endMonth: string | null
    createdAt: string
    updatedAt: string
}

export type ProjectRequest = Omit<Project, 'id' | 'createdAt' | 'updatedAt'>

export type Experience = {
    id: number
    jobTitle: string
    companyName: string
    location: string | null
    employmentType: EmploymentType | null
    startMonth: string // "2025-06"
    endMonth: string | null // null = works here now
    current: boolean
    description: string | null
    createdAt: string
    updatedAt: string
}

export type ExperienceRequest = Omit<Experience, 'id' | 'current' | 'createdAt' | 'updatedAt'>

export type Education = {
    id: number
    institution: string
    degree: string
    fieldOfStudy: string | null
    location: string | null
    grade: string | null
    startDate: string // "2023-08-01"
    endDate: string
    expected: boolean // the end date is after today: the course is still running
    createdAt: string
    updatedAt: string
}

export type EducationRequest = Omit<Education, 'id' | 'expected' | 'createdAt' | 'updatedAt'>
