import { useState } from 'react'
import type { ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toErrorResponse } from '../api/client'
import { changePassword, updateProfile } from '../api/users'
import { useAuth } from '../auth/AuthContext'
import Field, { inputClass } from '../components/Field'
import PageHeader from '../components/PageHeader'
import PasswordInput from '../components/PasswordInput'
import { useTheme } from '../theme/ThemeContext'
import type { Theme } from '../theme/ThemeContext'
import type { ChangePasswordRequest } from '../types/api'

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
                <PasswordCard />
            </div>
        </div>
    )
}

function Card({ title, description, children }: { title: string; description: string; children: ReactNode }) {
    return (
        <section className="flex flex-col gap-6 rounded-card bg-surface p-6 sm:p-8">
            <div className="flex flex-col gap-1">
                <h2 className="font-display text-2xl font-bold">{title}</h2>
                <p className="text-muted">{description}</p>
            </div>
            {children}
        </section>
    )
}

// A short "Saved" message that sits next to a button.
function Notice({ children }: { children: ReactNode }) {
    return (
        <span role="status" className="text-sm font-medium text-ink">
            ✓ {children}
        </span>
    )
}

function FormError({ message }: { message: string }) {
    return (
        <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 font-medium text-accent-text">
            {message}
        </p>
    )
}

const saveButtonClass = 'h-12 rounded-full bg-button px-6 font-semibold text-on-button disabled:opacity-60'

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

/* ---------- Change password ---------- */

// The backend names its two cross-field checks after methods; show them under the right box.
const serverFieldToFormField: Record<string, keyof ChangePasswordRequest> = {
    currentPassword: 'currentPassword',
    newPassword: 'newPassword',
    confirmNewPassword: 'confirmNewPassword',
    newPasswordsMatch: 'confirmNewPassword',
    newPasswordDifferent: 'newPassword',
}

function PasswordCard() {
    const [saved, setSaved] = useState(false)
    const [formError, setFormError] = useState<string | null>(null)

    const {
        register,
        handleSubmit,
        setError,
        getValues,
        getFieldState,
        trigger,
        control,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<ChangePasswordRequest>({ mode: 'onTouched' })

    // useWatch re-renders on every keystroke, so the tick appears while typing.
    const newPassword = useWatch({ control, name: 'newPassword' })
    const confirmNewPassword = useWatch({ control, name: 'confirmNewPassword' })
    const passwordsMatch = Boolean(newPassword) && newPassword === confirmNewPassword

    const onSubmit = async (data: ChangePasswordRequest) => {
        setSaved(false)
        setFormError(null)
        try {
            await changePassword(data)
            reset({ currentPassword: '', newPassword: '', confirmNewPassword: '' })
            setSaved(true)
        } catch (error) {
            const apiError = toErrorResponse(error)
            if (apiError.code === 'INVALID_CURRENT_PASSWORD') {
                setError('currentPassword', { message: apiError.message })
            } else if (apiError.code === 'VALIDATION_FAILED') {
                for (const fieldError of apiError.fieldErrors) {
                    const field = serverFieldToFormField[fieldError.field]
                    if (field) setError(field, { message: fieldError.message })
                }
            } else {
                setFormError(apiError.message)
            }
        }
    }

    return (
        <Card title="Change password" description="You'll stay logged in on this device after changing it.">
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
                {formError && <FormError message={formError} />}

                <Field label="Current password" error={errors.currentPassword?.message}>
                    <PasswordInput
                        autoComplete="current-password"
                        aria-invalid={errors.currentPassword ? true : undefined}
                        {...register('currentPassword', {
                            onChange: () => setSaved(false),
                            required: 'Current password is required.',
                        })}
                    />
                </Field>

                <Field label="New password" error={errors.newPassword?.message}>
                    <PasswordInput
                        autoComplete="new-password"
                        aria-invalid={errors.newPassword ? true : undefined}
                        {...register('newPassword', {
                            // Re-check the confirm box only once it has been visited,
                            // so it doesn't complain while it's still empty.
                            onChange: () => {
                                if (getFieldState('confirmNewPassword').isTouched) void trigger('confirmNewPassword')
                            },
                            required: 'New password is required.',
                            minLength: { value: 8, message: 'New password must be 8 to 72 characters.' },
                            maxLength: { value: 72, message: 'New password must be 8 to 72 characters.' },
                            pattern: {
                                value: /^(?=.*[A-Za-z])(?=.*\d).*$/,
                                message: 'New password must contain at least one letter and one number.',
                            },
                            validate: (value) =>
                                value !== getValues('currentPassword') ||
                                'New password must be different from the current password.',
                        })}
                    />
                </Field>

                <Field label="Confirm new password" error={errors.confirmNewPassword?.message}>
                    <PasswordInput
                        autoComplete="new-password"
                        aria-invalid={errors.confirmNewPassword ? true : undefined}
                        {...register('confirmNewPassword', {
                            required: 'Please confirm your new password.',
                            validate: (value) => value === getValues('newPassword') || 'New passwords do not match.',
                        })}
                    />
                    {passwordsMatch && !errors.confirmNewPassword && (
                        <span role="status" className="text-sm font-medium text-ink">
                            ✓ Passwords match
                        </span>
                    )}
                </Field>

                <div className="flex flex-wrap items-center gap-4">
                    <button type="submit" disabled={isSubmitting} className={saveButtonClass}>
                        {isSubmitting ? 'Changing…' : 'Change password'}
                    </button>
                    {saved && <Notice>Password changed</Notice>}
                </div>
            </form>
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