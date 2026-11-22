import axios, { isAxiosError } from 'axios'
import type { ErrorResponse } from '../types/api'

const TOKEN_KEY = 'trajectory.token'

export const tokenStorage = {
    get: () => localStorage.getItem(TOKEN_KEY),
    set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
    clear: () => localStorage.removeItem(TOKEN_KEY),
}

// One shared Axios instance for the whole app (architecture.md 5.3).
export const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api',
})

// Before every request: attach the token, if we have one.
api.interceptors.request.use((config) => {
    const token = tokenStorage.get()
    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})

// The AuthProvider registers what to do when the backend says "not logged in".
let onUnauthorized: () => void = () => {}
export function setUnauthorizedHandler(handler: () => void) {
    onUnauthorized = handler
}

// After every response: a 401 from a protected endpoint means the token is missing,
// invalid or expired, so log out. A 401 from /auth/login just means a wrong password.
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const isAuthCall = error.config?.url?.startsWith('/auth/')
        if (error.response?.status === 401 && !isAuthCall) {
            onUnauthorized()
        }
        return Promise.reject(error)
    },
)

// Turn any failed request into our standard error shape (api-design.md 2.4).
export function toErrorResponse(error: unknown): ErrorResponse {
    if (isAxiosError<ErrorResponse>(error) && error.response?.data?.code) {
        return error.response.data
    }
    return {
        timestamp: new Date().toISOString(),
        status: 0,
        error: 'Network Error',
        code: 'NETWORK_ERROR',
        message: 'Could not reach the server. Is the backend running?',
        path: '',
        fieldErrors: [],
    }
}