import type { LoginResponse, UserResponse } from '../types/api'
import { api } from './client'

export type RegisterRequest = {
    fullName: string
    email: string
    password: string
    confirmPassword: string
}

export type LoginRequest = {
    email: string
    password: string
}

export async function register(request: RegisterRequest): Promise<UserResponse> {
    const response = await api.post<UserResponse>('/auth/register', request)
    return response.data
}

export async function login(request: LoginRequest): Promise<LoginResponse> {
    const response = await api.post<LoginResponse>('/auth/login', request)
    return response.data
}