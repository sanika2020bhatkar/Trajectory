import type { ReactNode } from 'react'

type PageHeaderProps = {
    eyebrow: string
    title: string
    children?: ReactNode
}

function PageHeader({ eyebrow, title, children }: PageHeaderProps) {
    return (
        <div className="flex flex-col gap-3">
            <p className="text-sm font-semibold tracking-widest text-muted uppercase">{eyebrow}</p>
            <h1 className="font-display text-[1.875rem] font-medium tracking-display sm:text-4xl">{title}</h1>
            {children && <div className="max-w-2xl text-[0.9375rem] text-muted">{children}</div>}
        </div>
    )
}

export default PageHeader