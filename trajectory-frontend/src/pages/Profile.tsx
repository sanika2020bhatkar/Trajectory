import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { toErrorResponse } from '../api/client'
import { updateProfile } from '../api/users'
import { useAuth } from '../auth/AuthContext'
import Field, { inputClass } from '../components/Field'
import PageHeader from '../components/PageHeader'
import { Card, FormError, Notice, saveButtonClass } from '../components/SettingsCard'
import { useTheme } from '../theme/ThemeContext'
import type { Theme } from '../theme/ThemeContext'

function Profile() {
    const { user } = useAuth()

    return (
        <div className="flex flex-col gap-10">
            <PageHeader eyebrow="Profile" title="Your account">
                Signed in as {user?.email}
            </PageHeader>
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
                <div className="flex flex-col gap-6">
                    <DetailsCard />
                    <AppearanceCard />
                </div>
                <SecurityLinkCard />
            </div>
        </div>
    )
}

/* ---------- Your details: edit the full name ---------- */

function DetailsCard() {
    const { user, updateUser } = useAuth()
    const [saved, setSaved] = useState(false)
    const [formError, setFormError] = useState<string | null>(null)

    const {
        register,
        handleSubmit,
        setError,
        reset,
        formState: { errors, isSubmitting, isDirty },
    } = useForm<{ fullName: string }>({ defaultValues: { fullName: user?.fullName ?? '' } })

    const onSubmit = async (data: { fullName: string }) => {
        setSaved(false)
        setFormError(null)
        try {
            const updated = await updateProfile({ fullName: data.fullName.trim() })
            updateUser(updated) // the avatar letter and the dashboard greeting update at once
            reset({ fullName: updated.fullName })
            setSaved(true)
        } catch (error) {
            const apiError = toErrorResponse(error)
            const fieldError = apiError.fieldErrors.find((item) => item.field === 'fullName')
            if (fieldError) setError('fullName', { message: fieldError.message })
            else setFormError(apiError.message)
        }
    }

    return (
        <Card title="Your details" description="This is the name shown across Trajectory.">
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
                {formError && <FormError message={formError} />}

                <Field label="Full name" error={errors.fullName?.message}>
                    <input
                        autoComplete="name"
                        className={inputClass}
                        aria-invalid={errors.fullName ? true : undefined}
                        {...register('fullName', {
                            onChange: () => setSaved(false),
                            validate: (value) => value.trim() !== '' || 'Full name is required.',
                            maxLength: { value: 100, message: 'Full name must be at most 100 characters.' },
                        })}
                    />
                </Field>

                <label className="flex flex-col gap-2 text-sm font-medium">
                    Email
                    <input value={user?.email ?? ''} readOnly disabled className={`${inputClass} opacity-70`} />
                    <span className="font-normal text-muted">Your email is your login, so it can't be changed.</span>
                </label>

                <div className="flex flex-wrap items-center gap-4">
                    <button type="submit" disabled={isSubmitting || !isDirty} className={saveButtonClass}>
                        {isSubmitting ? 'Saving…' : 'Save name'}
                    </button>
                    {saved && <Notice>Name updated</Notice>}
                </div>
            </form>
        </Card>
    )
}

/* ---------- Security: kept on its own page ---------- */

// Changing the password lives on the Security page, one deliberate step away from everyday settings.
function SecurityLinkCard() {
    return (
        <Card title="Security" description="Your password is managed on its own page, away from everyday settings.">
            <Link
                to="/security"
                className="inline-flex h-12 items-center self-start rounded-full border border-line-strong px-6 font-medium hover:bg-surface-2"
            >
                Go to Security →
            </Link>
        </Card>
    )
}

/* ---------- Appearance: Light / Dark / System ---------- */

const THEME_OPTIONS: { value: Theme; label: string; hint: string }[] = [
    { value: 'light', label: 'Light', hint: 'Cream and taupe' },
    { value: 'dark', label: 'Dark', hint: 'Easy on the eyes at night' },
    { value: 'system', label: 'System', hint: 'Match this device' },
]

function AppearanceCard() {
    const { theme, setTheme } = useTheme()

    return (
        <Card title="Appearance" description="Saved in this browser. Changes apply straight away.">
            <fieldset className="grid gap-3 sm:grid-cols-3">
                <legend className="sr-only">Theme</legend>
                {THEME_OPTIONS.map((option) => {
                    const selected = theme === option.value
                    return (
                        <label
                            key={option.value}
                            className={`flex cursor-pointer flex-col gap-3 rounded-2xl border p-4 ${
                                selected ? 'border-accent bg-accent-soft' : 'border-line-strong'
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
                                    className="size-4 accent-[var(--accent)]"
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

// A tiny preview of each theme. Fixed colours on purpose: it shows the theme, not the current one.
function ThemeSwatch({ value }: { value: Theme }) {
    const light = (
        <span className="flex h-full flex-1 items-end gap-1 bg-[#e6dccd] p-2">
            <span className="h-2 w-6 rounded-full bg-[#151310]" />
            <span className="size-2 rounded-full bg-[#cc5500]" />
        </span>
    )
    const dark = (
        <span className="flex h-full flex-1 items-end gap-1 bg-[#151310] p-2">
            <span className="h-2 w-6 rounded-full bg-[#f3ebdd]" />
            <span className="size-2 rounded-full bg-[#e8732a]" />
        </span>
    )
    return (
        <span aria-hidden="true" className="flex h-14 overflow-hidden rounded-xl border border-line">
            {value !== 'dark' && light}
            {value !== 'light' && dark}
        </span>
    )
}

export default Profile