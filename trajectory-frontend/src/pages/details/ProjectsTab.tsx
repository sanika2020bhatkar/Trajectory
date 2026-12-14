import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toErrorResponse } from '../../api/client'
import { createProject, deleteProject, listProjects, updateProject } from '../../api/details'
import CopyButton from '../../components/CopyButton'
import Field, { inputClass } from '../../components/Field'
import type { Project, ProjectRequest } from '../../types/api'
import { formatMonth } from '../../utils/labels'
import { applyFieldErrors, blankToNull, checkMonth } from './formHelpers'
import MonthField from './MonthField'
import SectionTab from './SectionTab'
import type { EntryCardProps, EntryFormProps } from './SectionTab'
import { EntryCardFrame, FormShell, LinkValue, LongValue, Row } from './ui'

// "Mar 2026 – Dec 2026", "Since Mar 2026", "Until Dec 2026", or null when there are no months.
function period(start: string | null, end: string | null): string | null {
    if (start && end) return start === end ? formatMonth(start) : `${formatMonth(start)} – ${formatMonth(end)}`
    if (start) return `Since ${formatMonth(start)}`
    if (end) return `Until ${formatMonth(end)}`
    return null
}

// Everything about one project as plain text, for "Copy all" (FR-DET-08).
function projectAsText(p: Project): string {
    return [
        p.name,
        period(p.startMonth, p.endMonth),
        p.technologies && `Technologies: ${p.technologies}`,
        p.projectUrl && `Project link: ${p.projectUrl}`,
        p.sourceUrl && `Source code: ${p.sourceUrl}`,
        p.description,
    ]
        .filter(Boolean)
        .join('\n')
}

// My Details → Projects (FR-DET-06). Newest start month first; projects without months last.
function ProjectsTab() {
    return (
        <SectionTab<Project, ProjectRequest>
            singular="project"
            plural="projects"
            emptyText="Keep each project's description, technologies and links here, ready to paste into the projects section of a form."
            load={listProjects}
            create={createProject}
            update={updateProject}
            remove={deleteProject}
            nameOf={(project) => project.name}
            renderCard={(props) => <ProjectCard {...props} />}
            renderForm={(props) => <ProjectForm {...props} />}
        />
    )
}

function ProjectCard({ item: p, onEdit, onDelete }: EntryCardProps<Project>) {
    return (
        <EntryCardFrame title={p.name} subtitle={period(p.startMonth, p.endMonth)} copyAllText={projectAsText(p)} onEdit={onEdit} onDelete={onDelete}>
            {p.technologies && (
                <Row label="Technologies" wide>
                    <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{p.technologies}</span>
                    <CopyButton text={p.technologies} label={`Copy technologies of ${p.name}`} />
                </Row>
            )}
            {p.projectUrl && (
                <Row label="Project link">
                    <LinkValue url={p.projectUrl} copyLabel={`Copy project link of ${p.name}`} />
                </Row>
            )}
            {p.sourceUrl && (
                <Row label="Source code">
                    <LinkValue url={p.sourceUrl} copyLabel={`Copy source code link of ${p.name}`} />
                </Row>
            )}
            {p.description && (
                <Row label="Description" wide>
                    <LongValue text={p.description} copyLabel={`Copy description of ${p.name}`} />
                </Row>
            )}
        </EntryCardFrame>
    )
}

type FormValues = {
    name: string
    technologies: string
    projectUrl: string
    sourceUrl: string
    startMonth: string
    endMonth: string
    description: string
}

const FIELDS = ['name', 'technologies', 'projectUrl', 'sourceUrl', 'startMonth', 'endMonth', 'description'] as const
const URL_RULE = { value: /^\s*(https?:\/\/\S+)?\s*$/, message: 'Must be a valid http or https URL.' }

function ProjectForm({ title, submitLabel, initial, onSubmit, onCancel }: EntryFormProps<Project, ProjectRequest>) {
    const [formError, setFormError] = useState<string | null>(null)
    const {
        register,
        control,
        handleSubmit,
        setError,
        setFocus,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({
        defaultValues: {
            name: initial?.name ?? '',
            technologies: initial?.technologies ?? '',
            projectUrl: initial?.projectUrl ?? '',
            sourceUrl: initial?.sourceUrl ?? '',
            startMonth: initial?.startMonth ?? '',
            endMonth: initial?.endMonth ?? '',
            description: initial?.description ?? '',
        },
    })

    useEffect(() => {
        setFocus('name')
    }, [setFocus])

    const submit = async (data: FormValues) => {
        setFormError(null)
        try {
            await onSubmit({
                name: data.name.trim(),
                technologies: blankToNull(data.technologies),
                projectUrl: blankToNull(data.projectUrl),
                sourceUrl: blankToNull(data.sourceUrl),
                startMonth: blankToNull(data.startMonth),
                endMonth: blankToNull(data.endMonth),
                description: blankToNull(data.description),
            })
        } catch (error) {
            const apiError = toErrorResponse(error)
            if (!applyFieldErrors(apiError, setError, FIELDS)) setFormError(apiError.message)
        }
    }

    return (
        <FormShell title={title} submitLabel={submitLabel} submitting={isSubmitting} formError={formError} onSubmit={handleSubmit(submit)} onCancel={onCancel}>
            <Field label="Name" error={errors.name?.message}>
                <input
                    placeholder="e.g. Trajectory – job application tracker"
                    className={inputClass}
                    aria-invalid={errors.name ? true : undefined}
                    {...register('name', {
                        validate: (value) => value.trim() !== '' || 'Name is required.',
                        maxLength: { value: 150, message: 'Name must be at most 150 characters.' },
                    })}
                />
            </Field>

            <Field label="Technologies (optional)" error={errors.technologies?.message}>
                <input
                    placeholder="e.g. Java, Spring Boot, React, MySQL"
                    className={inputClass}
                    aria-invalid={errors.technologies ? true : undefined}
                    {...register('technologies', { maxLength: { value: 500, message: 'Technologies must be at most 500 characters.' } })}
                />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Project link (optional)" error={errors.projectUrl?.message}>
                    <input
                        type="url"
                        inputMode="url"
                        placeholder="https://"
                        className={inputClass}
                        aria-invalid={errors.projectUrl ? true : undefined}
                        {...register('projectUrl', {
                            pattern: URL_RULE,
                            maxLength: { value: 2048, message: 'Project link must be at most 2,048 characters.' },
                        })}
                    />
                </Field>
                <Field label="Source code link (optional)" error={errors.sourceUrl?.message}>
                    <input
                        type="url"
                        inputMode="url"
                        placeholder="https://github.com/…"
                        className={inputClass}
                        aria-invalid={errors.sourceUrl ? true : undefined}
                        {...register('sourceUrl', {
                            pattern: URL_RULE,
                            maxLength: { value: 2048, message: 'Source code link must be at most 2,048 characters.' },
                        })}
                    />
                </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Controller
                    control={control}
                    name="startMonth"
                    rules={{ validate: (value) => checkMonth(value, 'Start month', false) }}
                    render={({ field, fieldState }) => (
                        <MonthField label="Start month (optional)" value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
                    )}
                />
                <Controller
                    control={control}
                    name="endMonth"
                    rules={{
                        validate: (value, values) => {
                            const check = checkMonth(value, 'End month', false)
                            if (check !== true) return check
                            return !value || !values.startMonth || value >= values.startMonth || "End month can't be before the start month."
                        },
                    }}
                    render={({ field, fieldState }) => (
                        <MonthField label="End month (optional)" value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
                    )}
                />
            </div>

            <Field label="Description (optional)" error={errors.description?.message}>
                <textarea
                    rows={4}
                    placeholder="What it does, your role, and what you learned"
                    className={`${inputClass} h-auto min-h-[7rem] resize-y py-2.5 leading-normal`}
                    aria-invalid={errors.description ? true : undefined}
                    {...register('description', { maxLength: { value: 5000, message: 'Description must be at most 5,000 characters.' } })}
                />
            </Field>
        </FormShell>
    )
}

export default ProjectsTab
