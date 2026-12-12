import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toErrorResponse } from '../../api/client'
import { updateProfile } from '../../api/users'
import { useAuth } from '../../auth/AuthContext'
import Field, { inputClass } from '../../components/Field'
import { Card, FormError, Notice, saveButtonClass } from '../../components/SettingsCard'
import { initials } from '../../utils/labels'

// Settings → Profile: the avatar, the full name (editable) and the email (read-only).
function ProfileTab() {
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

    if (!user) return null

    const onSubmit = async (data: { fullName: string }) => {
        setSaved(false)
        setFormError(null)
        try {
            const updated = await updateProfile({ fullName: data.fullName.trim() })
            updateUser(updated) // the sidebar avatar and the dashboard greeting update at once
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
            <div className="flex items-center gap-4">
                <span
                    aria-hidden="true"
                    className="flex size-16 shrink-0 items-center justify-center rounded-full bg-accent text-[1.375rem] font-semibold text-white"
                >
                    {initials(user.fullName)}
                </span>
                <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-[1.0625rem] font-semibold">{user.fullName}</span>
                    <span className="text-[0.8125rem] text-muted">{memberSince(user.createdAt)}</span>
                </div>
            </div>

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

                <label className="flex flex-col gap-1.5 text-[0.8125rem] font-semibold">
                    Email
                    <input value={user.email} readOnly disabled className={`${inputClass} bg-surface-2 text-muted`} />
                    <span className="font-normal text-muted">Your email is your login, so it can't be changed.</span>
                </label>

                <div className="flex flex-wrap items-center gap-4">
                    <button type="submit" disabled={isSubmitting || !isDirty} className={saveButtonClass}>
                        {isSubmitting ? 'Saving…' : 'Save changes'}
                    </button>
                    {saved && <Notice>Name updated</Notice>}
                </div>
            </form>
        </Card>
    )
}

// "Member since November 2026", from the date the account was created.
function memberSince(createdAt: string | undefined): string {
    const date = createdAt ? new Date(createdAt) : null
    if (!date || Number.isNaN(date.getTime())) return 'Your Trajectory account'
    return `Member since ${date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}`
}

export default ProfileTab
