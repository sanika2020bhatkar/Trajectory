import EmptyState from '../../components/EmptyState'

// A stand-in for the tabs that are built in the next steps (M6 and M7).
function ComingSoonTab({ title }: { title: string }) {
    return <EmptyState title={title}>This tab is being built in the next step of v1.5.</EmptyState>
}

export default ComingSoonTab
