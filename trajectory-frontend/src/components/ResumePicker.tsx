import { useState } from 'react'
import { Link } from 'react-router'
import { MAX_RESUMES, MAX_VERSIONS } from '../api/resumes'
import type { Resume } from '../types/api'
import { formatShortDate } from '../utils/labels'
import Select from './Select'
import UploadResumeDialog from './UploadResumeDialog'
import type { UploadMode } from './UploadResumeDialog'

type ResumePickerProps = {
    resumes: Resume[]
    versionId: number | null
    onChange: (versionId: number | null) => void
    onUploaded: (resume: Resume) => void
    required: boolean
    error?: string
    hint?: string // e.g. "Pre-selected for you", shown under the dropdowns
}

// Choose which resume, and which version of it, was sent for an application (FR-RES-08).
// Two dropdowns: first the resume, then its version (the newest is picked for you).
function ResumePicker({ resumes, versionId, onChange, onUploaded, required, error, hint }: ResumePickerProps) {
    const [uploadMode, setUploadMode] = useState<UploadMode | null>(null)

    const selectedResume = resumes.find((resume) => resume.versions.some((v) => v.id === versionId))

    const chooseResume = (resumeId: string) => {
        const resume = resumes.find((r) => String(r.id) === resumeId)
        onChange(resume ? resume.versions[0].id : null)
    }

    const handleUploaded = (resume: Resume) => {
        setUploadMode(null)
        onUploaded(resume)
        onChange(resume.versions[0].id) // the upload is what this application was sent with
    }

    const canAddResume = resumes.length < MAX_RESUMES
    const canAddVersion = selectedResume !== undefined && selectedResume.versions.length < MAX_VERSIONS

    return (
        <div className="flex flex-col gap-3.5">
            {resumes.length === 0 ? (
                <div className="flex flex-col items-start gap-3 rounded-[0.625rem] border-2 border-dashed border-line-strong p-5">
                    <p className="text-sm text-muted">You haven't uploaded a resume yet. Upload the one you sent, and it's saved to your Resumes page too.</p>
                    <button
                        type="button"
                        onClick={() => setUploadMode({ kind: 'create' })}
                        className="h-11 rounded-[0.625rem] bg-button px-[1.125rem] text-sm font-semibold text-on-button"
                    >
                        + Upload a resume
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-2.5">
                    <label className="flex min-w-0 flex-col gap-1.5 text-[0.8125rem] font-semibold">
                        Resume {required && '*'}
                        <Select
                            value={selectedResume ? String(selectedResume.id) : ''}
                            onChange={(event) => chooseResume(event.target.value)}
                            aria-invalid={error ? true : undefined}
                        >
                            <option value="">{required ? 'Choose a resume' : 'No resume yet'}</option>
                            {resumes.map((resume) => (
                                <option key={resume.id} value={resume.id}>
                                    {resume.name}
                                </option>
                            ))}
                        </Select>
                    </label>
                    <label className="flex min-w-0 flex-col gap-1.5 text-[0.8125rem] font-semibold">
                        Version
                        <Select
                            value={versionId ?? ''}
                            onChange={(event) => onChange(Number(event.target.value))}
                            disabled={!selectedResume}
                        >
                            {!selectedResume && <option value="">Choose a resume first</option>}
                            {selectedResume?.versions.map((version, index) => (
                                <option key={version.id} value={version.id}>
                                    v{version.versionNumber}
                                    {index === 0 ? ' (latest)' : ''} · {formatShortDate(version.uploadedAt)}
                                </option>
                            ))}
                        </Select>
                    </label>
                </div>
            )}

            {error && <span className="text-[0.8125rem] font-medium text-accent-text">{error}</span>}
            {!error && hint && <span className="text-[0.8125rem] text-muted">{hint}</span>}

            {resumes.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.8125rem]">
                    <span className="text-muted">Sent something new?</span>
                    {selectedResume && canAddVersion && (
                        <button
                            type="button"
                            onClick={() => setUploadMode({ kind: 'version', resume: selectedResume })}
                            className="font-semibold text-accent-text hover:underline"
                        >
                            + New version of {selectedResume.name}
                        </button>
                    )}
                    {canAddResume && (
                        <button
                            type="button"
                            onClick={() => setUploadMode({ kind: 'create' })}
                            className="font-semibold text-accent-text hover:underline"
                        >
                            + New resume
                        </button>
                    )}
                    <Link to="/resumes" className="text-muted hover:text-ink">
                        Manage resumes →
                    </Link>
                </div>
            )}

            {uploadMode && (
                <UploadResumeDialog open mode={uploadMode} onClose={() => setUploadMode(null)} onUploaded={handleUploaded} />
            )}
        </div>
    )
}

export default ResumePicker
