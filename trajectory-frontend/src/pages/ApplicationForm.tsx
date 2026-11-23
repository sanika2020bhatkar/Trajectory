import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'
import { createApplication, getApplication, updateApplication } from '../api/applications'
import { toErrorResponse } from '../api/client'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import Field, { inputClass } from '../components/Field'
import PageHeader from '../components/PageHeader'
import Select from '../components/Select'
import StatusBadge from '../components/StatusBadge'
import type {
    ApplicationDetail,
    ApplicationRequest,
    ApplicationStatus,
    EmploymentType,
    JobSource,
    WorkMode,
} from '../types/api'
import {
    EMPLOYMENT_TYPE_LABELS,
    JOB_SOURCE_LABELS,
    STATUS_LABELS,
    STATUSES,
    todayIso,
    WORK_MODE_LABELS,
} from '../utils/labels'

// Everything in a form box is text; empty dropdowns are ''.
type FormValues = {
    companyName: string
    jobTitle: string
    jobUrl: string
    location: string
    workMode: WorkMode | ''
    jobSource: JobSource | ''
    employmentType: EmploymentType | ''
    status: ApplicationStatus
    applicationDate: string
    jobDescription: string
    notes: string
}

const EMPTY_FORM: FormValues = {
    companyName: '',
    jobTitle: '',
    jobUrl: '',
    location: '',
    workMode: '',
    jobSource: '',
    employmentType: '',
    status: 'APPLIED',
    applicationDate: todayIso(),
    jobDescription: '',
    notes: '',
}

function toFormValues(application: ApplicationDetail): FormValues {
    return {
        companyName: application.companyName,
        jobTitle: application.jobTitle,
        jobUrl: application.jobUrl ?? '',
        location: application.location ?? '',
        workMode: application.workMode ?? '',
        jobSource: application.jobSource ?? '',
        employmentType: application.employmentType ?? '',
        status: application.status,
        applicationDate: application.applicationDate ?? '',
        jobDescription: application.jobDescription ?? '',
        notes: application.notes ?? '',
    }
}

// Empty boxes are sent as null, which the API reads as "not filled in".
function toRequest(values: FormValues, includeStatus: boolean): ApplicationRequest {
    const text = (value: string) => value.trim() || null
    return {
        companyName: values.companyName.trim(),
        jobTitle: values.jobTitle.trim(),
        jobUrl: text(values.jobUrl),
        location: text(values.location),
        workMode: values.workMode || null,
        jobSource: values.jobSource || null,
        employmentType: values.employmentType || null,
        applicationDate: values.applicationDate || null,
        notes: text(values.notes),
        jobDescription: text(values.jobDescription),
        ...(includeStatus ? { status: values.status } : {}),
    }
}

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="flex flex-col gap-5 rounded-card bg-surface p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold">{title}</h2>
            {children}
        </section>
    )
}

function ApplicationForm() {
    const { id } = useParams()
    const isEdit = id !== undefined
    const navigate = useNavigate()

    const [original, setOriginal] = useState<ApplicationDetail | null>(null)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [formError, setFormError] = useState<string | null>(null)
    const [duplicate, setDuplicate] = useState<{ message: string; request: ApplicationRequest } | null>(null)
    const [savingAnyway, setSavingAnyway] = useState(false)

    const {
        register,
        handleSubmit,
        reset,
        setError,
        getValues,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({ defaultValues: EMPTY_FORM, mode: 'onTouched' })

    // Editing: load the application and fill the form with it.
    useEffect(() => {
        if (!id) return
        getApplication(id)
            .then((application) => {
                setOriginal(application)
                reset(toFormValues(application))
            })
            .catch((error) => setLoadError(toErrorResponse(error).message))
    }, [id, reset])

    // When editing, the status can't change here, so the date rule uses the saved status.
    const statusForDateRule = () => (isEdit ? original?.status : getValues('status'))

    const goToApplication = (saved: ApplicationDetail) => navigate(`/applications/${saved.id}`)

    const showServerErrors = (error: unknown, request: ApplicationRequest) => {
        const apiError = toErrorResponse(error)
        if (apiError.code === 'POSSIBLE_DUPLICATE') {
            setDuplicate({ message: apiError.message, request })
        } else if (apiError.code === 'VALIDATION_FAILED' && apiError.fieldErrors.length > 0) {
            for (const fieldError of apiError.fieldErrors) {
                setError(fieldError.field as keyof FormValues, { message: fieldError.message })
            }
        } else {
            setFormError(apiError.message)
        }
    }

    const onSubmit = async (values: FormValues) => {
        setFormError(null)
        const request = toRequest(values, !isEdit)
        try {
            const saved = isEdit ? await updateApplication(id, request) : await createApplication(request)
            goToApplication(saved)
        } catch (error) {
            showServerErrors(error, request)
        }
    }

    const saveAnyway = async () => {
        if (!duplicate) return
        setSavingAnyway(true)
        try {
            goToApplication(await createApplication(duplicate.request, true))
        } catch (error) {
            setDuplicate(null)
            showServerErrors(error, duplicate.request)
        } finally {
            setSavingAnyway(false)
        }
    }

    if (loadError) {
        return (
            <EmptyState
                title="Couldn't open this application"
                action={
                    <Link to="/applications" className="font-semibold text-accent-text">
                        ← Back to all applications
                    </Link>
                }
            >
                {loadError}
            </EmptyState>
        )
    }

    if (isEdit && !original) {
        return <p className="py-16 text-center text-muted">Loading the application…</p>
    }

    return (
        <div className="flex flex-col gap-8">
            <PageHeader
                eyebrow={isEdit ? `${original?.companyName} · ${original?.jobTitle}` : 'New application'}
                title={isEdit ? 'Edit application' : 'Add an application'}
            >
                {isEdit ? 'Update the details. The status is changed from the application page.' : 'Only company and job title are required. You can fill in the rest later.'}
            </PageHeader>

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
                {formError && (
                    <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 font-medium text-accent-text">
                        {formError}
                    </p>
                )}

                <Section title="The job">
                    <div className="grid gap-5 sm:grid-cols-2">
                        <Field label="Company *" error={errors.companyName?.message}>
                            <input
                                className={inputClass}
                                aria-invalid={errors.companyName ? true : undefined}
                                {...register('companyName', {
                                    validate: (v) => v.trim() !== '' || 'Company name is required.',
                                    maxLength: { value: 150, message: 'Company name must be at most 150 characters.' },
                                })}
                            />
                        </Field>
                        <Field label="Job title *" error={errors.jobTitle?.message}>
                            <input
                                className={inputClass}
                                aria-invalid={errors.jobTitle ? true : undefined}
                                {...register('jobTitle', {
                                    validate: (v) => v.trim() !== '' || 'Job title is required.',
                                    maxLength: { value: 150, message: 'Job title must be at most 150 characters.' },
                                })}
                            />
                        </Field>
                    </div>
                    <Field label="Job posting link" error={errors.jobUrl?.message}>
                        <input
                            type="url"
                            placeholder="https://"
                            className={inputClass}
                            aria-invalid={errors.jobUrl ? true : undefined}
                            {...register('jobUrl', {
                                maxLength: { value: 2048, message: 'Job URL must be at most 2,048 characters.' },
                                validate: (v) => v.trim() === '' || /^https?:\/\/\S+$/.test(v.trim()) || 'Must be a valid http or https URL.',
                            })}
                        />
                    </Field>
                    <Field label="Job description" error={errors.jobDescription?.message}>
            <textarea
                rows={5}
                placeholder="Paste the job description here"
                className={`${inputClass} h-auto py-3`}
                aria-invalid={errors.jobDescription ? true : undefined}
                {...register('jobDescription', {
                    maxLength: { value: 20000, message: 'Job description must be at most 20,000 characters.' },
                })}
            />
                    </Field>
                </Section>

                <Section title="Details">
                    <div className="grid gap-5 sm:grid-cols-2">
                        <Field label="Location" error={errors.location?.message}>
                            <input
                                placeholder="e.g. Pune"
                                className={inputClass}
                                aria-invalid={errors.location ? true : undefined}
                                {...register('location', {
                                    maxLength: { value: 150, message: 'Location must be at most 150 characters.' },
                                })}
                            />
                        </Field>
                        <Field label="Work mode">
                            <Select {...register('workMode')}>
                                <option value="">Not specified</option>
                                {Object.entries(WORK_MODE_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>
                                        {label}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Where you found it">
                            <Select {...register('jobSource')}>
                                <option value="">Not specified</option>
                                {Object.entries(JOB_SOURCE_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>
                                        {label}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Employment type">
                            <Select {...register('employmentType')}>
                                <option value="">Not specified</option>
                                {Object.entries(EMPLOYMENT_TYPE_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>
                                        {label}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                    </div>
                </Section>

                <Section title="Progress">
                    <div className="grid gap-5 sm:grid-cols-2">
                        {isEdit && original ? (
                            <div className="flex flex-col gap-2 text-sm font-medium">
                                Status
                                <div className="flex h-13 items-center">
                                    <StatusBadge status={original.status} />
                                </div>
                            </div>
                        ) : (
                            <Field label="Status">
                                <Select {...register('status', { deps: ['applicationDate'] })}>
                                    {STATUSES.map((status) => (
                                        <option key={status} value={status}>
                                            {STATUS_LABELS[status]}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                        )}
                        <Field label="Date applied" error={errors.applicationDate?.message}>
                            <input
                                type="date"
                                max={todayIso()}
                                className={inputClass}
                                aria-invalid={errors.applicationDate ? true : undefined}
                                {...register('applicationDate', {
                                    validate: (value) => {
                                        if (!value && statusForDateRule() !== 'SAVED') {
                                            return 'Application date is required unless the status is Saved.'
                                        }
                                        if (value && value > todayIso()) {
                                            return "Application date can't be in the future."
                                        }
                                        return true
                                    },
                                })}
                            />
                        </Field>
                    </div>
                    <Field label="Notes" error={errors.notes?.message}>
            <textarea
                rows={4}
                placeholder="Referrals, contacts, what to prepare…"
                className={`${inputClass} h-auto py-3`}
                aria-invalid={errors.notes ? true : undefined}
                {...register('notes', {
                    maxLength: { value: 5000, message: 'Notes must be at most 5,000 characters.' },
                })}
            />
                    </Field>
                </Section>

                <div className="flex flex-wrap items-center gap-3">
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="h-13 rounded-full bg-button px-7 font-semibold text-on-button disabled:opacity-60"
                    >
                        {isSubmitting ? 'Saving…' : isEdit ? 'Save changes' : 'Add application'}
                    </button>
                    <Link
                        to={isEdit ? `/applications/${id}` : '/applications'}
                        className="inline-flex h-13 items-center rounded-full px-5 font-medium text-muted hover:text-ink"
                    >
                        Cancel
                    </Link>
                </div>
            </form>

            <ConfirmDialog
                open={duplicate !== null}
                title="Possible duplicate"
                confirmLabel={savingAnyway ? 'Saving…' : 'Save anyway'}
                busy={savingAnyway}
                onConfirm={saveAnyway}
                onCancel={() => setDuplicate(null)}
            >
                {duplicate?.message} Do you want to save this one as well?
            </ConfirmDialog>
        </div>
    )
}

export default ApplicationForm