import { Navigate, Route, Routes } from 'react-router'
import ProtectedRoute from './auth/ProtectedRoute'
import Layout from './components/Layout'
import PageTitle from './components/PageTitle'
import ApplicationDetails from './pages/ApplicationDetails'
import ApplicationForm from './pages/ApplicationForm'
import ApplicationsList from './pages/ApplicationsList'
import Dashboard from './pages/Dashboard'
import Landing from './pages/Landing'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import Register from './pages/Register'
import Resumes from './pages/Resumes'
import MyDetails from './pages/details/MyDetails'
import Settings from './pages/settings/Settings'

function App() {
    return (
        <>
            <PageTitle />
            <Routes>
                {/* Public pages: no sidebar */}
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                {/* App pages: only for logged-in users, and they share the sidebar from Layout */}
                <Route element={<ProtectedRoute />}>
                    <Route element={<Layout />}>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/applications" element={<ApplicationsList />} />
                        <Route path="/applications/new" element={<ApplicationForm />} />
                        <Route path="/applications/:id" element={<ApplicationDetails />} />
                        <Route path="/applications/:id/edit" element={<ApplicationForm />} />
                        <Route path="/resumes" element={<Resumes />} />
                        <Route path="/details" element={<Navigate to="/details/quick" replace />} />
                        <Route path="/details/:tab" element={<MyDetails />} />
                        <Route path="/settings" element={<Navigate to="/settings/profile" replace />} />
                        <Route path="/settings/:tab" element={<Settings />} />
                        {/* v1.2: Profile and Security became tabs of Settings; old links still work */}
                        <Route path="/profile" element={<Navigate to="/settings/profile" replace />} />
                        <Route path="/security" element={<Navigate to="/settings/security" replace />} />
                    </Route>
                </Route>

                {/* Anything else */}
                <Route path="*" element={<NotFound />} />
            </Routes>
        </>
    )
}

export default App