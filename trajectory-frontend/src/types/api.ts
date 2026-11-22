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