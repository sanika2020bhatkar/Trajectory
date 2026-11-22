import { Link } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import PageHeader from '../components/PageHeader'

function Dashboard() {
    const { user } = useAuth()
    const firstName = user?.fullName.split(' ')[0]

    return (
        <div className="flex flex-col gap-8">
            <PageHeader eyebrow="Dashboard" title={`Hi, ${firstName}`}>
                You're logged in for real. Stat cards, the route and the status chart arrive in step F7.
            </PageHeader>
            <Link
                to="/applications/new"
                className="inline-flex h-13 w-fit items-center rounded-full bg-button px-6 font-semibold text-on-button"
            >
                + Add application
            </Link>
        </div>
    )
}

export default Dashboard