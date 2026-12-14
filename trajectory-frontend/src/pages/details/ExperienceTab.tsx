import { useEffect, useId, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toErrorResponse } from '../../api/client'
import { createExperience, deleteExperience, listExperience, updateExperience } from '../../api/details'
import CopyButton from '../../components/CopyButton'
import Field, { inputClass } from '../../components/Field'
import Select from '../../components/Select'
import type { EmploymentType, Experience, ExperienceRequest } from '../../types/api'
import { EMPLOYMENT_TYPE_LABELS, formatMonth } from '../../utils/labels'
import { applyFieldErrors, blankToNull, checkMonth } from './formHelpers'
import LocationSuggestions from './LocationSuggestions'
import MonthField from './MonthField'
import SectionTab from './SectionTab'
import type { EntryCardProps, EntryFormProps } from './SectionTab'
import { EntryCardFrame, FormShell, LongValue, Row } from './ui'

// "Jun 2025 – Present" or "Jun 2025 – Dec 2025".
function period(e: Experience): string {
    return `${formatMonth(e.startMonth)} – ${e.endMonth ? formatMonth(e.endMonth) : 'Present'}`
}

// "Internship · Pune" (the company has its own row with a Copy button), or null when neither is given.
function subtitle(e: Experience): string | null {
    return [e.employmentType && EMPLOYMENT_TYPE_LABELS[e.employmentType], e.location].filter(Boolean).join(' · ') || null
}

// Everything about one entry as plain text, for "Copy all" (FR-DET-08).
function experienceAsText(e: Experience): string {
    return [`${e.jobTitle} at ${e.companyName}`, subtitle(e), period(e), e.description]
        .filter(Boolean)
        .join('\n')
}

// My Details → Experience (FR-DET-07). Current roles first, then the most recent.
function ExperienceTab() {
    return (
        <SectionTab<Experience, ExperienceRequest>
            singular="experience entry"
            plural="experience entries"
            emptyText="Keep your jobs and internships here with their exact months, ready to paste into the experience section of a form."
            load={listExperience}
            create={createExperience}
            update={updateExperience}
            remove={deleteExperience}
            nameOf={(entry) => `${entry.jobTitle} at ${entry.companyName}`}
            renderCard={(props) => <ExperienceCard {...props} />}
            renderForm={(props) => <ExperienceForm {...props} />}
        />
    )
}

function ExperienceCard({ item: e, onEdit, onDelete }: EntryCardProps<Experience>) {
    return (
        <EntryCardFrame
            title={e.jobTitle}
            subtitle={subtitle(e)}
            badge={e.current && <span className="rounded-full bg-green-soft px-2.5 py-0.5 text-[0.75rem] font-semibold text-green-ink">Current</span>}
            copyAllText={experienceAsText(e)}
            onEdit={onEdit}
            onDelete={onDelete}
        >
            <Row label="Company">
                <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{e.companyName}</span>
                <CopyButton text={e.companyName} label={`Copy company of ${e.jobTitle}`} />
            </Row>
            <Row label="Dates">
                <span className="font-medium">{period(e)}</span>
            </Row>
            {e.description && (
                <Row label="Description" wide>
                    <LongValue text={e.description} copyLabel={`Copy description of ${e.jobTitle}`} />
                </Row>
            )}
        </EntryCardFrame>
    )
}

type FormValues = {
    jobTitle: string
    companyName: string
    location: string
    employmentType: EmploymentType | ''
    startMonth: string
    endMonth: string
    current: boolean
    description: string
}

const FIELDS = ['jobTitle', 'companyName', 'location', 'employmentType', 'startMonth', 'endMonth', 'description'] as const

function ExperienceForm({ title, submitLabel, initial, onSubmit, onCancel }: EntryFormProps<Experience, ExperienceRequest>) {
    const [formError, setFormError] = useState<string | null>(null)
    const locationListId = useId()
    const {
        register,
        control,
        handleSubmit,
        setError,
        setFocus,
        setValue,
        clearErrors,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({
        defaultValues: {
            jobTitle: initial?.jobTitle ?? '',
            companyName: initial?.companyName ?? '',
            location: initial?.location ?? '',
            employmentType: initial?.employmentType ?? '',
            startMonth: initial?.startMonth ?? '',
            endMonth: initial?.endMonth ?? '',
            current: initial ? initial.current : false,
            description: initial?.description ?? '',
        },
    })
    const current = useWatch({ control, name: 'current' })

    useEffect(() => {
        setFocus('jobTitle')
    }, [setFocus])

    const submit = async (data: FormValues) => {
        setFormError(null)
        try {
            await onSubmit({
                jobTitle: data.jobTitle.trim(),
                companyName: data.companyName.trim(),
                location: blankToNull(data.location),
                employmentType: data.employmentType || null,
                startMonth: data.startMonth,
                endMonth: data.current ? null : blankToNull(data.endMonth), // no end month = works here now
                description: blankToNull(data.description),
            })
        } catch (error) {
            const apiError = toErrorResponse(error)
            if (!applyFieldErrors(apiError, setError, FIELDS)) setFormError(apiError.message)
        }
    }

    return (
        <FormShell title={title} submitLabel={submitLabel} submitting={isSubmitting} formError={formError} onSubmit={handleSubmit(submit)} onCancel={onCancel}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Job title" error={errors.jobTitle?.message}>
                    <input
                        placeholder="e.g. Software Engineering Intern"
                        className={inputClass}
                        aria-invalid={errors.jobTitle ? true : undefined}
                        {...register('jobTitle', {
                            validate: (value) => value.trim() !== '' || 'Job title is required.',
                            maxLength: { value: 150, message: 'Job title must be at most 150 characters.' },
                        })}
                    />
                </Field>
                <Field label="Company" error={errors.companyName?.message}>
                    <input
                        className={inputClass}
                        aria-invalid={errors.companyName ? true : undefined}
                        {...register('companyName', {
                            validate: (value) => value.trim() !== '' || 'Company is required.',
                            maxLength: { value: 150, message: 'Company must be at most 150 characters.' },
                        })}
                    />
                </Field>
                <Field label="Employment type (optional)" error={errors.employmentType?.message}>
                    <Select {...register('employmentType')}>
                        <option value="">Not specified</option>
                        {(Object.keys(EMPLOYMENT_TYPE_LABELS) as EmploymentType[]).map((type) => (
                            <option key={type} value={type}>
                                {EMPLOYMENT_TYPE_LABELS[type]}
                            </option>
                        ))}
                    </Select>
                </Field>
                <Field label="Location (optional)" error={errors.location?.message}>
                    <input
                        list={locationListId}
                        autoComplete="off"
                        placeholder="e.g. Pune"
                        className={inputClass}
                        aria-invalid={errors.location ? true : undefined}
                        {...register('location', { maxLength: { value: 150, message: 'Location must be at most 150 characters.' } })}
                    />
                    <LocationSuggestions id={locationListId} />
                </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Controller
                    control={control}
                    name="startMonth"
                    rules={{ validate: (value) => checkMonth(value, 'Start month', true) }}
                    render={({ field, fieldState }) => (
                        <MonthField label="Start month" value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
                    )}
                />
                <Controller
                    control={control}
                    name="endMonth"
                    rules={{
                        validate: (value, values) => {
                            if (values.current) return true
                            const check = checkMonth(value, 'End month', true)
                            if (check !== true) return check
                            return !values.startMonth || value >= values.startMonth || "End month can't be before the start month."
                        },
                    }}
                    render={({ field, fieldState }) => (
                        <MonthField label="End month" value={current ? '' : field.value} onChange={field.onChange} error={fieldState.error?.message} disabled={current} />
                    )}
                />
            </div>

            <label className="flex min-h-11 items-center gap-2.5 text-sm font-medium">
                <input
                    type="checkbox"
                    className="size-[1.125rem] accent-accent"
                    {...register('current', {
                        onChange: (event) => {
                            if (event.target.checked) {
                                setValue('endMonth', '')
                                clearErrors('endMonth')
                            }
                        },
                    })}
                />
                I currently work here
            </label>

            <Field label="Description (optional)" error={errors.description?.message}>
                <textarea
                    rows={4}
                    placeholder="What you worked on and what you achieved"
                    className={`${inputClass} h-auto min-h-[7rem] resize-y py-2.5 leading-normal`}
                    aria-invalid={errors.description ? true : undefined}
                    {...register('description', { maxLength: { value: 5000, message: 'Description must be at most 5,000 characters.' } })}
                />
            </Field>
        </FormShell>
    )
}

export default ExperienceTab
