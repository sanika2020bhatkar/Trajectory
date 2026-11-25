import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

export type Theme = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'trajectory.theme'
const darkQuery = '(prefers-color-scheme: dark)'

type ThemeContextValue = {
    theme: Theme // what the user picked
    resolvedTheme: 'light' | 'dark' // what is on screen right now
    setTheme: (theme: Theme) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

// localStorage can be blocked (private mode, strict settings), so never let it crash the app.
function readSavedTheme(): Theme {
    try {
        const saved = localStorage.getItem(STORAGE_KEY)
        if (saved === 'light' || saved === 'dark' || saved === 'system') return saved
    } catch {
        // ignore
    }
    return 'system'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [theme, setThemeState] = useState<Theme>(readSavedTheme)
    const [systemDark, setSystemDark] = useState(() => window.matchMedia(darkQuery).matches)

    // Follow the device setting live, e.g. when the laptop switches to dark mode at sunset.
    useEffect(() => {
        const media = window.matchMedia(darkQuery)
        const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches)
        media.addEventListener('change', onChange)
        return () => media.removeEventListener('change', onChange)
    }, [])

    const resolvedTheme = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme

    // Put (or remove) the "dark" class on <html>; index.css swaps the colours from there.
    useEffect(() => {
        document.documentElement.classList.toggle('dark', resolvedTheme === 'dark')
    }, [resolvedTheme])

    const value = useMemo(
        () => ({
            theme,
            resolvedTheme,
            setTheme: (next: Theme) => {
                setThemeState(next)
                try {
                    localStorage.setItem(STORAGE_KEY, next)
                } catch {
                    // ignore: the choice still works until the tab is closed
                }
            },
        }),
        [theme, resolvedTheme],
    )

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
    const context = useContext(ThemeContext)
    if (!context) {
        throw new Error('useTheme must be used inside <ThemeProvider>')
    }
    return context
}