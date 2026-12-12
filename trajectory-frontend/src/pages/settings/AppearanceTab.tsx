import { Card } from '../../components/SettingsCard'
import { useTheme } from '../../theme/ThemeContext'
import type { Theme } from '../../theme/ThemeContext'

const THEME_OPTIONS: { value: Theme; label: string; hint: string }[] = [
    { value: 'light', label: 'Light', hint: 'Warm off-white' },
    { value: 'dark', label: 'Dark', hint: 'Easy on the eyes at night' },
    { value: 'system', label: 'System', hint: 'Match this device' },
]

// Settings → Appearance: Light, Dark or System. Saved in this browser; changes apply at once.
// Radio buttons, so the arrow keys move between the three choices.
function AppearanceTab() {
    const { theme, setTheme } = useTheme()

    return (
        <Card title="Theme" description="Choose how Trajectory looks on this device. Changes apply straight away.">
            <fieldset className="grid gap-3 sm:grid-cols-3">
                <legend className="sr-only">Theme</legend>
                {THEME_OPTIONS.map((option) => {
                    const selected = theme === option.value
                    return (
                        <label
                            key={option.value}
                            className={`flex cursor-pointer flex-col gap-3 rounded-xl border-2 p-3 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
                                selected ? 'border-accent bg-accent-soft' : 'border-line-strong hover:bg-surface-2'
                            }`}
                        >
                            <ThemeSwatch value={option.value} />
                            <span className="flex items-center gap-2 font-semibold">
                                <input
                                    type="radio"
                                    name="theme"
                                    value={option.value}
                                    checked={selected}
                                    onChange={() => setTheme(option.value)}
                                    className="size-4 accent-[var(--accent)] outline-none"
                                />
                                {option.label}
                            </span>
                            <span className="text-sm text-muted">{option.hint}</span>
                        </label>
                    )
                })}
            </fieldset>
        </Card>
    )
}

// A tiny picture of each theme: a page with a card, a line of text and the orange accent.
// Fixed colours on purpose: it shows that theme, whichever one is on screen now.
const LIGHT = { page: '#fbfaf7', card: '#ffffff', line: '#ece8e1', ink: '#1f1d1a', accent: '#c2551f' }
const DARK = { page: '#141311', card: '#1c1a17', line: 'rgb(242 238 230 / 0.12)', ink: '#f2eee6', accent: '#e07a45' }

function MiniPage({ colors }: { colors: typeof LIGHT }) {
    return (
        <span className="flex h-full flex-1 p-2" style={{ background: colors.page }}>
            <span
                className="flex flex-1 flex-col justify-end gap-1.5 rounded-md border p-2"
                style={{ background: colors.card, borderColor: colors.line }}
            >
                <span className="h-1.5 w-3/4 rounded-full" style={{ background: colors.ink }} />
                <span className="h-1.5 w-1/3 rounded-full" style={{ background: colors.accent }} />
            </span>
        </span>
    )
}

function ThemeSwatch({ value }: { value: Theme }) {
    return (
        <span aria-hidden="true" className="flex h-16 overflow-hidden rounded-lg border border-line-strong">
            {value !== 'dark' && <MiniPage colors={LIGHT} />}
            {value !== 'light' && <MiniPage colors={DARK} />}
        </span>
    )
}

export default AppearanceTab
