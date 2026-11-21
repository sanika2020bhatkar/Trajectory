import { Link, useParams } from 'react-router'
import PageHeader from '../components/PageHeader'

function ApplicationDetails() {
    const { id } = useParams()

    return (
        <div className="flex flex-col gap-8">
            <PageHeader eyebrow={`Application ${id}`} title="Application details">
                Details, the Change status dialog and the history timeline arrive in step F6.
            </PageHeader>
            <div className="flex flex-wrap gap-3">
                <Link
                    to={`/applications/${id}/edit`}
                    className="inline-flex h-12 items-center rounded-full border border-line-strong px-5 font-medium"
                >
                    Edit
                </Link>
                <Link to="/applications" className="inline-flex h-12 items-center px-2 font-medium text-accent-text">
                    ← Back to all applications
                </Link>
            </div>
        </div>
    )
}

export default ApplicationDetails