import type { UserResponse } from '../types/api'
import { api } from './client'

export async function getMe(): Promise<UserResponse> {
    const response = await api.get<UserResponse>('/users/me')
    return response.data
}