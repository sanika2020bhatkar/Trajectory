import type { ChangePasswordRequest, UpdateProfileRequest, UserResponse } from '../types/api'
import { api } from './client'

export async function getMe(): Promise<UserResponse> {
    const response = await api.get<UserResponse>('/users/me')
    return response.data
}

export async function updateProfile(request: UpdateProfileRequest): Promise<UserResponse> {
    const response = await api.put<UserResponse>('/users/me', request)
    return response.data
}

export async function changePassword(request: ChangePasswordRequest): Promise<void> {
    await api.put('/users/me/password', request)
}