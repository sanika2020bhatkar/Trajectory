import { useParams } from 'react-router'
import PageHeader from '../components/PageHeader'

function ApplicationForm() {
    const { id } = useParams()
    const isEdit = id !== undefined

    return (
        <PageHeader
            eyebrow={isEdit ? `Application ${id}` : 'New application'}
            title={isEdit ? 'Edit application' : 'Add an application'}
        >
            The form arrives in step F5. The same page is used for adding and editing.
        </PageHeader>
    )
}

export default ApplicationForm