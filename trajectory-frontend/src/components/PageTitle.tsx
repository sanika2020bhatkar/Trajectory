import { useEffect } from 'react'
import { matchPath, useLocation } from 'react-router'

// The text in the browser tab for each page. More specific paths come first.
const TITLES: { path: string; title: string }[] = [
    { path: '/', title: 'Trajectory · Job application tracker' },
    { path: '/login', title: 'Log in · Trajectory' },
    { path: '/register', title: 'Create account · Trajectory' },
    { path: '/dashboard', title: 'Dashboard · Trajectory' },
    { path: '/applications', title: 'Applications · Trajectory' },
    { path: '/applications/new', title: 'Add application · Trajectory' },
    { path: '/applications/:id/edit', title: 'Edit application · Trajectory' },
    { path: '/applications/:id', title: 'Application details · Trajectory' },
    { path: '/resumes', title: 'Resumes · Trajectory' },
    { path: '/details/quick', title: 'Quick details · My Details · Trajectory' },
    { path: '/details/certifications', title: 'Certifications · My Details · Trajectory' },
    { path: '/details/projects', title: 'Projects · My Details · Trajectory' },
    { path: '/details/experience', title: 'Experience · My Details · Trajectory' },
    { path: '/details/education', title: 'Education · My Details · Trajectory' },
    { path: '/settings/profile', title: 'Profile · Settings · Trajectory' },
    { path: '/settings/security', title: 'Security · Settings · Trajectory' },
    { path: '/settings/appearance', title: 'Appearance · Settings · Trajectory' },
]

// Draws nothing; it only updates document.title whenever the address changes.
function PageTitle() {
    const { pathname } = useLocation()

    useEffect(() => {
        const match = TITLES.find((entry) => matchPath(entry.path, pathname))
        document.title = match ? match.title : 'Page not found · Trajectory'
    }, [pathname])

    return null
}

export default PageTitle