import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type { Control } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'
import { createApplication, getApplication, listLocations, updateApplication } from '../api/applications'
import { toErrorResponse } from '../api/client'
import { listResumes, suggestedVersionId } from '../api/resumes'
import AutofillCard from '../components/AutofillCard'
import type { AutofillOutcome } from '../components/AutofillCard'
import Breadcrumb from '../components/Breadcrumb'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import Field, { inputClass } from '../components/Field'
import PdfPreview from '../components/PdfPreview'
import ResumePicker from '../components/ResumePicker'
import Select from '../components/Select'
import StatusBadge from '../components/StatusBadge'
import type {
    ApplicationDetail,
    ApplicationRequest,
    ApplicationStatus,
    AutofillFields,
    AutofillResponse,
    EmploymentType,
    JobSource,
    Resume,
    WorkMode,
} from '../types/api'
import { mergeLocations, SUGGESTED_LOCATIONS } from '../utils/locations'
import {
    EMPLOYMENT_TYPE_LABELS,
    JOB_SOURCE_GROUPS,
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
    jobSourceOther: string
    employmentType: EmploymentType | ''
    status: ApplicationStatus
    applicationDate: string
    jobDescription: string
    notes: string
    resumeVersionId: number | null
}

const EMPTY_FORM: FormValues = {
    companyName: '',
    jobTitle: '',
    jobUrl: '',
    location: '',
    workMode: '',
    jobSource: '',
    jobSourceOther: '',
    employmentType: '',
    status: 'APPLIED',
    applicationDate: todayIso(),
    jobDescription: '',
    notes: '',
    resumeVersionId: null,
}

function toFormValues(application: ApplicationDetail): FormValues {
    return {
        companyName: application.companyName,
        jobTitle: application.jobTitle,
        jobUrl: application.jobUrl ?? '',
        location: application.location ?? '',
        workMode: application.workMode ?? '',
        jobSource: application.jobSource ?? '',
        jobSourceOther: application.jobSourceOther ?? '',
        employmentType: application.employmentType ?? '',
        status: application.status,
        applicationDate: application.applicationDate ?? '',
        jobDescription: application.jobDescription ?? '',
        notes: application.notes ?? '',
        resumeVersionId: application.resume?.versionId ?? null,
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
        // BR-15: the typed text only goes with Other.
        jobSourceOther: values.jobSource === 'OTHER' ? text(values.jobSourceOther) : null,
        employmentType: values.employmentType || null,
        applicationDate: values.applicationDate || null,
        notes: text(values.notes),
        jobDescription: text(values.jobDescription),
        resumeVersionId: values.resumeVersionId,
        ...(includeStatus ? { status: values.status } : {}),
    }
}

const card = 'rounded-panel border border-line bg-surface'

// The form fields Auto-fill can fill, with the names used in its summary.
const AUTOFILL_LABELS: Record<keyof AutofillFields, string> = {
    companyName: 'Company',
    jobTitle: 'Job title',
    jobUrl: 'Job posting link',
    jobDescription: 'Job description',
    location: 'Location',
    workMode: 'Work mode',
    employmentType: 'Employment type',
    jobSource: 'Where you found it',
}

type AutofilledValues = Partial<Record<keyof AutofillFields, string>>

// "Auto-filled", shown while the field still holds the value Auto-fill put there (FR-AUTO-05).
// Editing the field changes its value, so the mark goes away.
function AutofilledMark({ control, name, value }: { control: Control<FormValues>; name: keyof AutofillFields; value?: string }) {
    const current = useWatch({ control, name })
    if (value === undefined || current !== value) return null
    return (
        <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[0.6875rem] font-semibold text-accent-text">
            Auto-filled
        </span>
    )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className={`${card} flex flex-col gap-4 p-[1.375rem]`}>
            <h2 className="text-[0.9375rem] font-semibold">{title}</h2>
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
    const [resumes, setResumes] = useState<Resume[] | null>(null)
    const [resumesError, setResumesError] = useState<string | null>(null)
    const [showMobilePreview, setShowMobilePreview] = useState(false)
    const [autoVersionId, setAutoVersionId] = useState<number | null>(null)
    // Location suggestions: the built-in list at once, then the user's own places in front when they arrive.
    const [locationOptions, setLocationOptions] = useState<string[]>(SUGGESTED_LOCATIONS)
    // The values Auto-fill put in each field, to mark them until the user edits them.
    const [autofilled, setAutofilled] = useState<AutofilledValues>({})

    const {
        register,
        handleSubmit,
        reset,
        setError,
        getValues,
        setValue,
        setFocus,
        control,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({ defaultValues: EMPTY_FORM, mode: 'onTouched' })

    // The user's resumes, for the "Resume sent" picker.
    useEffect(() => {
        listResumes()
            .then((data) => {
                setResumes(data)
                // New application: pre-select the obvious resume so it's usually one click.
                // (Editing keeps what was saved, and never guesses for a deleted version.)
                if (!isEdit && getValues('resumeVersionId') === null) {
                    const suggestion = suggestedVersionId(data)
                    setAutoVersionId(suggestion)
                    setValue('resumeVersionId', suggestion)
                }
            })
            .catch((error) => setResumesError(toErrorResponse(error).message))
    }, [isEdit, getValues, setValue])

    // The places this user typed before (FR-APP-12). If this fails, the built-in list is still there.
    useEffect(() => {
        let ignore = false
        listLocations()
            .then((own) => {
                if (!ignore) setLocationOptions(mergeLocations(own))
            })
            .catch(() => {})
        return () => {
            ignore = true
        }
    }, [])

    // Re-render when these change: the preview follows the chosen version, and "required" follows the status.
    const chosenVersionId = useWatch({ control, name: 'resumeVersionId' })
    const chosenStatus = useWatch({ control, name: 'status' })
    const chosenSource = useWatch({ control, name: 'jobSource' })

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

    // When editing, the status can't change here, so the date and resume rules use the saved status.
    const statusForDateRule = () => (isEdit ? original?.status : getValues('status'))
    const resumeRequired = (isEdit ? original?.status : chosenStatus) !== 'SAVED'

    // An upload from the picker: add it to the list (or replace the resume it belongs to).
    const addUploadedResume = (resume: Resume) =>
        setResumes((current) => [resume, ...(current ?? []).filter((r) => r.id !== resume.id)])

    const chosenResume = resumes?.find((r) => r.versions.some((v) => v.id === chosenVersionId))
    const chosenVersion = chosenResume?.versions.find((v) => v.id === chosenVersionId)
    const preview = chosenResume && chosenVersion && (
        <PdfPreview
            resumeId={chosenResume.id}
            versionId={chosenVersion.id}
            filename={chosenVersion.originalFilename}
            title={`${chosenResume.name} · v${chosenVersion.versionNumber}`}
        />
    )
    const resumeWasDeleted = isEdit && original !== null && original.status !== 'SAVED' && original.resume === null

    // Auto-fill: fill only the empty fields and never change what the user typed (BR-16).
    const applySuggestions = ({ fields }: AutofillResponse): AutofillOutcome => {
        const filled: string[] = []
        const kept: string[] = []
        const nowFilled: AutofilledValues = {}
        for (const name of Object.keys(AUTOFILL_LABELS) as (keyof AutofillFields)[]) {
            const suggestion = fields[name]
            if (suggestion === null || suggestion === '') continue
            const current = getValues(name)
            if (current.trim() === '') {
                setValue(name, suggestion, { shouldDirty: true, shouldValidate: true })
                nowFilled[name] = suggestion
                filled.push(AUTOFILL_LABELS[name])
            } else if (current.trim() !== suggestion) {
                kept.push(AUTOFILL_LABELS[name])
            }
        }
        setAutofilled((before) => ({ ...before, ...nowFilled }))
        return { filled, kept }
    }
    const mark = (name: keyof AutofillFields) => (
        <AutofilledMark control={control} name={name} value={autofilled[name]} />
    )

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
            <div className="flex flex-col gap-[1.375rem]">
                <Breadcrumb trail={[{ label: 'Applications', to: '/applications' }, { label: 'Edit' }]} />
                <EmptyState
                    title="Couldn't open this application"
                    action={
                        <Link
                            to="/applications"
                            className="inline-flex h-11 items-center rounded-[0.625rem] bg-button px-[1.125rem] text-sm font-semibold text-on-button"
                        >
                            Back to your applications
                        </Link>
                    }
                >
                    {loadError}
                </EmptyState>
            </div>
        )
    }

    if (isEdit && !original) {
        return <p className="py-16 text-center text-muted">Loading the application…</p>
    }

    const trail = isEdit && original
        ? [
              { label: 'Applications', to: '/applications' },
              { label: original.companyName, to: `/applications/${original.id}` },
              { label: 'Edit' },
          ]
        : [{ label: 'Applications', to: '/applications' }, { label: 'New' }]

    return (
        <div className="flex flex-col gap-[1.375rem]">
            <Breadcrumb trail={trail} />
            <h1 className="font-display text-[1.875rem] font-medium tracking-display sm:text-[2.125rem]">
                {isEdit ? 'Edit application' : 'New application'}
            </h1>

            {/* Wide screens: the form on the left, the resume card on the right (it stays in view).
                Phones: the form, then the resume card, then the buttons, so the resume comes before "Add". */}
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
                <form
                    id="application-form"
                    onSubmit={handleSubmit(onSubmit)}
                    noValidate
                    className="flex min-w-0 flex-col gap-[1.125rem]"
                >
                    {formError && (
                        <p role="alert" className="rounded-[0.625rem] bg-accent-soft px-4 py-3 text-sm font-medium text-accent-text">
                            {formError}
                        </p>
                    )}

                    {/* Auto-fill is for new applications only (FR-AUTO-01). */}
                    {!isEdit && <AutofillCard onSuggestions={applySuggestions} />}

                    <Section title="The job">
                        <div className="grid gap-3.5 sm:grid-cols-2">
                            <Field label="Company *" error={errors.companyName?.message} mark={mark('companyName')}>
                                <input
                                    className={inputClass}
                                    aria-invalid={errors.companyName ? true : undefined}
                                    {...register('companyName', {
                                        validate: (v) => v.trim() !== '' || 'Company name is required.',
                                        maxLength: { value: 150, message: 'Company name must be at most 150 characters.' },
                                    })}
                                />
                            </Field>
                            <Field label="Job title *" error={errors.jobTitle?.message} mark={mark('jobTitle')}>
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
                        <Field label="Job posting link" error={errors.jobUrl?.message} mark={mark('jobUrl')}>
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
                        <Field label="Job description" error={errors.jobDescription?.message} mark={mark('jobDescription')}>
                            <textarea
                                rows={4}
                                placeholder="Paste the job description so you have it later"
                                className={`${inputClass} h-auto py-2.5 leading-normal`}
                                aria-invalid={errors.jobDescription ? true : undefined}
                                {...register('jobDescription', {
                                    maxLength: { value: 20000, message: 'Job description must be at most 20,000 characters.' },
                                })}
                            />
                        </Field>
                    </Section>

                    <Section title="Details">
                        <div className="grid gap-3.5 sm:grid-cols-2">
                            <Field label="Location" error={errors.location?.message} mark={mark('location')}>
                                {/* Suggestions while typing; any other place can still be typed (FR-APP-12). */}
                                <input
                                    placeholder="Start typing, e.g. Pune"
                                    list="location-suggestions"
                                    autoComplete="off"
                                    className={inputClass}
                                    aria-invalid={errors.location ? true : undefined}
                                    {...register('location', {
                                        maxLength: { value: 150, message: 'Location must be at most 150 characters.' },
                                    })}
                                />
                                <datalist id="location-suggestions">
                                    {locationOptions.map((place) => (
                                        <option key={place} value={place} />
                                    ))}
                                </datalist>
                            </Field>
                            <Field label="Work mode" mark={mark('workMode')}>
                                <Select {...register('workMode')}>
                                    <option value="">Not specified</option>
                                    {Object.entries(WORK_MODE_LABELS).map(([value, label]) => (
                                        <option key={value} value={value}>
                                            {label}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label="Employment type" mark={mark('employmentType')}>
                                <Select {...register('employmentType')}>
                                    <option value="">Not specified</option>
                                    {Object.entries(EMPLOYMENT_TYPE_LABELS).map(([value, label]) => (
                                        <option key={value} value={value}>
                                            {label}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label="Where you found it" mark={mark('jobSource')}>
                                <Select
                                    {...register('jobSource', {
                                        // Picking Other moves the cursor into its box (after it appears).
                                        onChange: (event) => {
                                            if (event.target.value === 'OTHER') {
                                                requestAnimationFrame(() => setFocus('jobSourceOther'))
                                            }
                                        },
                                    })}
                                >
                                    <option value="">Not specified</option>
                                    {JOB_SOURCE_GROUPS.map((group) => (
                                        <optgroup key={group.label} label={group.label}>
                                            {group.sources.map((source) => (
                                                <option key={source} value={source}>
                                                    {JOB_SOURCE_LABELS[source]}
                                                </option>
                                            ))}
                                        </optgroup>
                                    ))}
                                    <option value="OTHER">{JOB_SOURCE_LABELS.OTHER}</option>
                                </Select>
                            </Field>
                            {/* "Other" opens a box to say where (FR-APP-13, BR-15). */}
                            {chosenSource === 'OTHER' && (
                                <div className="sm:col-span-2">
                                    <Field label="Where did you find it?" error={errors.jobSourceOther?.message}>
                                        <input
                                            placeholder="e.g. Alumni newsletter"
                                            className={inputClass}
                                            aria-invalid={errors.jobSourceOther ? true : undefined}
                                            {...register('jobSourceOther', {
                                                maxLength: { value: 100, message: 'Where you found it must be at most 100 characters.' },
                                            })}
                                        />
                                    </Field>
                                </div>
                            )}
                        </div>
                    </Section>

                    <Section title="Status">
                        <div className="grid gap-3.5 sm:grid-cols-2">
                            {isEdit && original ? (
                                <div className="flex flex-col gap-1.5 text-[0.8125rem] font-semibold">
                                    Status
                                    <div className="flex h-11 items-center">
                                        <StatusBadge status={original.status} />
                                    </div>
                                    <span className="font-normal text-muted">Change it from the application page.</span>
                                </div>
                            ) : (
                                <Field label="Status">
                                    <Select
                                        {...register('status', {
                                            deps: ['applicationDate', 'resumeVersionId'],
                                            // A suggested resume only makes sense once you've applied:
                                            // clear it for Saved, bring it back when you switch away again.
                                            onChange: (event) => {
                                                const current = getValues('resumeVersionId')
                                                if (event.target.value === 'SAVED' && current === autoVersionId) {
                                                    setValue('resumeVersionId', null)
                                                } else if (event.target.value !== 'SAVED' && current === null) {
                                                    setValue('resumeVersionId', autoVersionId)
                                                }
                                            },
                                        })}
                                    >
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
                                rows={3}
                                placeholder="Anything to remember: referrer, rounds, salary range"
                                className={`${inputClass} h-auto py-2.5 leading-normal`}
                                aria-invalid={errors.notes ? true : undefined}
                                {...register('notes', {
                                    maxLength: { value: 5000, message: 'Notes must be at most 5,000 characters.' },
                                })}
                            />
                        </Field>
                    </Section>
                </form>

                {/* The resume that was sent, with its preview (FR-RES-08, FR-RES-09). */}
                <aside
                    aria-label="Resume sent"
                    className={`${card} flex min-w-0 flex-col gap-3.5 p-[1.125rem] lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1`}
                >
                    <div className="flex flex-col gap-1">
                        <h2 className="text-[0.9375rem] font-semibold">Resume sent{resumeRequired && ' *'}</h2>
                        <span className="text-[0.8125rem] text-muted">
                            {resumeRequired
                                ? 'Applications keep this exact version, even after you upload newer ones.'
                                : 'Optional for saved jobs. You can choose it when you apply.'}
                        </span>
                    </div>
                    {resumeWasDeleted && (
                        <p className="rounded-[0.625rem] bg-accent-soft px-4 py-3 text-sm font-medium text-accent-text">
                            The resume version used for this application was deleted. Choose the one you sent.
                        </p>
                    )}
                    {resumesError ? (
                        <p className="text-sm font-medium text-accent-text">{resumesError}</p>
                    ) : !resumes ? (
                        <p className="text-sm text-muted">Loading your resumes…</p>
                    ) : (
                        <Controller
                            name="resumeVersionId"
                            control={control}
                            rules={{
                                validate: (value) =>
                                    value !== null ||
                                    (isEdit ? original?.status : getValues('status')) === 'SAVED' ||
                                    'Choose the resume version you sent for this application.',
                            }}
                            render={({ field }) => (
                                <ResumePicker
                                    resumes={resumes}
                                    versionId={field.value}
                                    onChange={(versionId) => {
                                        field.onChange(versionId)
                                        field.onBlur()
                                    }}
                                    onUploaded={addUploadedResume}
                                    required={resumeRequired}
                                    error={errors.resumeVersionId?.message}
                                    hint={field.value !== null && field.value === autoVersionId
                                        ? 'Pre-selected: the latest version of your most recently updated resume. Change it if you sent a different one.'
                                        : undefined}
                                />
                            )}
                        />
                    )}

                    {/* Wide screens: the preview is always shown. Phones: it opens on request. */}
                    {preview ? (
                        <>
                            <button
                                type="button"
                                onClick={() => setShowMobilePreview((open) => !open)}
                                aria-expanded={showMobilePreview}
                                className="inline-flex h-10 items-center self-start rounded-[0.625rem] border border-line-strong bg-surface px-4 text-sm font-semibold hover:bg-surface-2 lg:hidden"
                            >
                                {showMobilePreview ? 'Hide preview' : 'Show preview'}
                            </button>
                            <div className={showMobilePreview ? '' : 'hidden lg:block'}>{preview}</div>
                        </>
                    ) : (
                        <div className="hidden h-[26.25rem] flex-col items-center justify-center gap-1.5 rounded-[0.625rem] bg-surface-2 px-6 text-center lg:flex">
                            <p className="text-[0.9375rem] font-semibold">Resume preview</p>
                            <p className="text-[0.8125rem] text-muted">
                                Choose the resume you sent, and it appears here so you can check it's the right one.
                            </p>
                        </div>
                    )}
                </aside>

                <div className="flex flex-wrap items-center gap-2.5 lg:col-start-1">
                    <button
                        type="submit"
                        form="application-form"
                        disabled={isSubmitting}
                        className="h-[2.875rem] rounded-[0.625rem] bg-button px-[1.375rem] text-[0.9375rem] font-semibold text-on-button disabled:opacity-60"
                    >
                        {isSubmitting ? 'Saving…' : isEdit ? 'Save changes' : 'Add application'}
                    </button>
                    <Link
                        to={isEdit ? `/applications/${id}` : '/applications'}
                        className="inline-flex h-[2.875rem] items-center rounded-[0.625rem] border border-line-strong bg-surface px-[1.125rem] text-[0.9375rem] font-semibold hover:bg-surface-2"
                    >
                        Cancel
                    </Link>
                </div>
            </div>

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
