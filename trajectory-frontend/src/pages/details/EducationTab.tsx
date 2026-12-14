import { useEffect, useId, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toErrorResponse } from '../../api/client'
import { createEducation, deleteEducation, listEducation, updateEducation } from '../../api/details'
import CopyButton from '../../components/CopyButton'
import Field, { inputClass } from '../../components/Field'
import type { Education, EducationRequest } from '../../types/api'
import { formatDate, formatDateDmy, todayIso } from '../../utils/labels'
import { applyFieldErrors, blankToNull } from './formHelpers'
import LocationSuggestions from './LocationSuggestions'
import SectionTab from './SectionTab'
import type { EntryCardProps, EntryFormProps } from './SectionTab'
import { EntryCardFrame, FormShell, Row } from './ui'

// "B.Tech in Computer Engineering", or just "B.Tech".
function title(e: Education): string {
    return e.fieldOfStudy ? `${e.degree} in ${e.fieldOfStudy}` : e.degree
}

// "MIT World Peace University · Pune"
function subtitle(e: Education): string {
    return [e.institution, e.location].filter(Boolean).join(' · ')
}

// Everything about one entry as plain text, for "Copy all" (FR-DET-08). Dates are DD/MM/YYYY.
function educationAsText(e: Education): string {
    return [
        title(e),
        subtitle(e),
        e.grade && `Grade: ${e.grade}`,
        `${formatDateDmy(e.startDate)} – ${formatDateDmy(e.endDate)}${e.expected ? ' (expected)' : ''}`,
    ]
        .filter(Boolean)
        .join('\n')
}

// My Details → Education (FR-DET-10). The latest end date first, so the current course is on top.
function EducationTab() {
    return (
        <SectionTab<Education, EducationRequest>
            singular="education entry"
            plural="education entries"
            emptyText="Keep your degrees and school results here with their exact start and end dates, so you never have to guess them on a form again."
            load={listEducation}
            create={createEducation}
            update={updateEducation}
            remove={deleteEducation}
            nameOf={title}
            renderCard={(props) => <EducationCard {...props} />}
            renderForm={(props) => <EducationForm {...props} />}
        />
    )
}

function EducationCard({ item: e, onEdit, onDelete }: EntryCardProps<Education>) {
    const name = title(e)
    return (
        <EntryCardFrame
            title={name}
            subtitle={subtitle(e)}
            badge={e.expected && <span className="rounded-full bg-green-soft px-2.5 py-0.5 text-[0.75rem] font-semibold text-green-ink">Ongoing</span>}
            copyAllText={educationAsText(e)}
            onEdit={onEdit}
            onDelete={onDelete}
        >
            <Row label="Institution">
                <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{e.institution}</span>
                <CopyButton text={e.institution} label={`Copy institution of ${name}`} />
            </Row>
            <Row label="Degree">
                <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{e.degree}</span>
                <CopyButton text={e.degree} label={`Copy degree of ${name}`} />
            </Row>
            {e.fieldOfStudy && (
                <Row label="Field of study">
                    <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{e.fieldOfStudy}</span>
                    <CopyButton text={e.fieldOfStudy} label={`Copy field of study of ${name}`} />
                </Row>
            )}
            {e.grade && (
                <Row label="Grade">
                    <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{e.grade}</span>
                    <CopyButton text={e.grade} label={`Copy grade of ${name}`} />
                </Row>
            )}
            <Row label="Start date">
                <span className="font-medium">{formatDate(e.startDate)}</span>
                <CopyButton text={formatDateDmy(e.startDate)} label={`Copy start date of ${name}`} />
            </Row>
            <Row label={e.expected ? 'End date (expected)' : 'End date'}>
                <span className="font-medium">{e.expected ? `Expected ${formatDate(e.endDate)}` : formatDate(e.endDate)}</span>
                <CopyButton text={formatDateDmy(e.endDate)} label={`Copy end date of ${name}`} />
            </Row>
        </EntryCardFrame>
    )
}

type FormValues = {
    institution: string
    degree: string
    fieldOfStudy: string
    location: string
    grade: string
    startDate: string
    endDate: string
}

const FIELDS = ['institution', 'degree', 'fieldOfStudy', 'location', 'grade', 'startDate', 'endDate'] as const

function EducationForm({ title: formTitle, submitLabel, initial, onSubmit, onCancel }: EntryFormProps<Education, EducationRequest>) {
    const [formError, setFormError] = useState<string | null>(null)
    const locationListId = useId()
    const {
        register,
        control,
        handleSubmit,
        setError,
        setFocus,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({
        defaultValues: {
            institution: initial?.institution ?? '',
            degree: initial?.degree ?? '',
            fieldOfStudy: initial?.fieldOfStudy ?? '',
            location: initial?.location ?? '',
            grade: initial?.grade ?? '',
            startDate: initial?.startDate ?? '',
            endDate: initial?.endDate ?? '',
        },
    })
    const startDate = useWatch({ control, name: 'startDate' })

    useEffect(() => {
        setFocus('institution')
    }, [setFocus])

    const submit = async (data: FormValues) => {
        setFormError(null)
        try {
            await onSubmit({
                institution: data.institution.trim(),
                degree: data.degree.trim(),
                fieldOfStudy: blankToNull(data.fieldOfStudy),
                location: blankToNull(data.location),
                grade: blankToNull(data.grade),
                startDate: data.startDate,
                endDate: data.endDate,
            })
        } catch (error) {
            const apiError = toErrorResponse(error)
            if (!applyFieldErrors(apiError, setError, FIELDS)) setFormError(apiError.message)
        }
    }

    const required = (label: string, max: number) => ({
        validate: (value: string) => value.trim() !== '' || `${label} is required.`,
        maxLength: { value: max, message: `${label} must be at most ${max} characters.` },
    })
    const optional = (label: string, max: number) => ({
        maxLength: { value: max, message: `${label} must be at most ${max} characters.` },
    })

    return (
        <FormShell title={formTitle} submitLabel={submitLabel} submitting={isSubmitting} formError={formError} onSubmit={handleSubmit(submit)} onCancel={onCancel}>
            <Field label="Institution" error={errors.institution?.message}>
                <input
                    placeholder="e.g. MIT World Peace University"
                    className={inputClass}
                    aria-invalid={errors.institution ? true : undefined}
                    {...register('institution', required('Institution', 150))}
                />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Degree" error={errors.degree?.message}>
                    <input
                        placeholder="e.g. B.Tech or HSC (12th)"
                        className={inputClass}
                        aria-invalid={errors.degree ? true : undefined}
                        {...register('degree', required('Degree', 150))}
                    />
                </Field>
                <Field label="Field of study (optional)" error={errors.fieldOfStudy?.message}>
                    <input
                        placeholder="e.g. Computer Engineering"
                        className={inputClass}
                        aria-invalid={errors.fieldOfStudy ? true : undefined}
                        {...register('fieldOfStudy', optional('Field of study', 150))}
                    />
                </Field>
                <Field label="Location (optional)" error={errors.location?.message}>
                    <input
                        list={locationListId}
                        autoComplete="off"
                        placeholder="e.g. Pune"
                        className={inputClass}
                        aria-invalid={errors.location ? true : undefined}
                        {...register('location', optional('Location', 150))}
                    />
                    <LocationSuggestions id={locationListId} />
                </Field>
                <Field label="Grade (optional)" error={errors.grade?.message}>
                    <input
                        placeholder="e.g. 8.7 CGPA or 89%"
                        className={inputClass}
                        aria-invalid={errors.grade ? true : undefined}
                        {...register('grade', optional('Grade', 50))}
                    />
                </Field>
                <Field label="Start date" error={errors.startDate?.message}>
                    <input
                        type="date"
                        max={todayIso()}
                        className={inputClass}
                        aria-invalid={errors.startDate ? true : undefined}
                        {...register('startDate', {
                            validate: (value) =>
                                !value ? 'Start date is required.' : value <= todayIso() || "Start date can't be in the future.",
                        })}
                    />
                </Field>
                <Field label="End date (or expected end date)" error={errors.endDate?.message}>
                    <input
                        type="date"
                        min={startDate || undefined}
                        className={inputClass}
                        aria-invalid={errors.endDate ? true : undefined}
                        {...register('endDate', {
                            validate: (value, values) =>
                                !value
                                    ? 'End date is required.'
                                    : !values.startDate || value >= values.startDate || "End date can't be before the start date.",
                        })}
                    />
                </Field>
            </div>
        </FormShell>
    )
}

export default EducationTab
