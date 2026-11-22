import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './AuthContext'

function ProtectedRoute() {
    const { user, loading } = useAuth()
    const location = useLocation()

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-page text-muted">
                Loading…
            </div>
        )
    }

    if (!user) {
        // Remember where they wanted to go, so login can send them back there.
        return <Navigate to="/login" replace state={{ from: location.pathname }} />
    }

    return <Outlet />
}

export default ProtectedRoute