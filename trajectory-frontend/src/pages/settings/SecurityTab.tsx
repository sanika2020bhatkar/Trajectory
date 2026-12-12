import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toErrorResponse } from '../../api/client'
import { changePassword } from '../../api/users'
import Field from '../../components/Field'
import PasswordInput from '../../components/PasswordInput'
import { Card, FormError, Notice, saveButtonClass } from '../../components/SettingsCard'
import type { ChangePasswordRequest } from '../../types/api'

// Settings → Security: change the password (FR-AUTH-08), plus a few safety tips.
// The current password is always required, so someone at an unlocked laptop can't change it.
function SecurityTab() {
    return (
        <div className="flex flex-col gap-5">
            <PasswordCard />
            <section className="flex flex-col gap-2 rounded-panel bg-surface-2 px-6 py-5">
                <h2 className="text-[0.9375rem] font-semibold">Staying safe</h2>
                <ul className="flex list-disc flex-col gap-2 pl-5 text-sm text-ink-soft">
                    <li>Use a password you don't use anywhere else.</li>
                    <li>Log out when you're done on a shared or public computer.</li>
                    <li>You're signed out automatically after an hour, so an open tab doesn't stay logged in forever.</li>
                </ul>
            </section>
        </div>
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
        <Card title="Change password" description="At least 8 characters, with a letter and a number. You'll stay logged in on this device.">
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

export default SecurityTab
