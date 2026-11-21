import { Link } from 'react-router'
import PageHeader from '../components/PageHeader'

function ApplicationsList() {
    return (
        <div className="flex flex-col gap-8">
            <PageHeader eyebrow="Applications" title="All your applications">
                Search, filters and pages arrive in step F4. For now, try opening a pretend application:
            </PageHeader>
            <div className="flex flex-wrap gap-3">
                <Link to="/applications/12" className="rounded-card bg-surface px-6 py-4 font-medium hover:bg-surface-2">
                    Application 12 →
                </Link>
                <Link to="/applications/42" className="rounded-card bg-surface px-6 py-4 font-medium hover:bg-surface-2">
                    Application 42 →
                </Link>
            </div>
        </div>
    )
}

export default ApplicationsList