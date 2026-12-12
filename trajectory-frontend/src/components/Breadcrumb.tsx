import { Fragment } from 'react'
import { Link } from 'react-router'

type Crumb = { label: string; to?: string }

// "Applications / Orbit Systems / Edit": the way back to the pages above this one.
function Breadcrumb({ trail }: { trail: Crumb[] }) {
    return (
        <nav aria-label="Breadcrumb" className="text-[0.8125rem] break-words text-muted">
            {trail.map((crumb, index) => (
                <Fragment key={crumb.label + index}>
                    {index > 0 && ' / '}
                    {crumb.to ? (
                        <Link to={crumb.to} className="text-accent-text hover:underline">
                            {crumb.label}
                        </Link>
                    ) : (
                        <span aria-current="page">{crumb.label}</span>
                    )}
                </Fragment>
            ))}
        </nav>
    )
}

export default Breadcrumb
