import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import * as authApi from '../api/auth'
import { setUnauthorizedHandler, tokenStorage } from '../api/client'
import { getMe } from '../api/users'
import type { UserResponse } from '../types/api'

type AuthContextValue = {
    user: UserResponse | null
    loading: boolean
    login: (email: string, password: string) => Promise<void>
    logout: () => void
    updateUser: (user: UserResponse) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<UserResponse | null>(null)
    // Only wait at start-up if there is a saved token to check.
    const [loading, setLoading] = useState(() => tokenStorage.get() !== null)

    const logout = useCallback(() => {
        tokenStorage.clear()
        setUser(null)
    }, [])

    // When the app opens: if a token was saved earlier, check it is still valid.
    useEffect(() => {
        setUnauthorizedHandler(logout)

        if (!tokenStorage.get()) return
        getMe()
            .then(setUser)
            .catch(() => logout())
            .finally(() => setLoading(false))
    }, [logout])

    const login = useCallback(async (email: string, password: string) => {
        const response = await authApi.login({ email, password })
        tokenStorage.set(response.accessToken)
        setUser(response.user)
    }, [])

    const value = useMemo(
        () => ({ user, loading, login, logout, updateUser: setUser }),
        [user, loading, login, logout],
    )

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext)
    if (!context) {
        throw new Error('useAuth must be used inside <AuthProvider>')
    }
    return context
}