import { Link } from 'react-router-dom'
import { Card } from '@/components/shared/Card'
import { useInputTypesQuery, useJsEventsQuery, useValidationsQuery, useFormsQuery, useSubmissionsQuery } from '../hooks/useAdminFormBuilderQueries'
import { AdminModuleLayout } from '../shared/AdminModuleLayout'
import { AdminQueryBoundary } from '../shared/AdminQueryBoundary'
import styles from '../shared/AdminFormBuilder.module.css'

export default function DashboardPage() {
  const inputTypesQuery = useInputTypesQuery()
  const validationsQuery = useValidationsQuery()
  const jsEventsQuery = useJsEventsQuery()
  const formsQuery = useFormsQuery()
  const submissionsQuery = useSubmissionsQuery()
  const inputTypes = inputTypesQuery.data ?? []
  const validations = validationsQuery.data ?? []
  const jsEvents = jsEventsQuery.data ?? []
  const forms = formsQuery.data ?? []
  const submissions = submissionsQuery.data ?? []
  const metrics = [
    ['Published forms', forms.filter((form) => form.status === 'published' && form.isActive !== false).length],
    ['Drafts', forms.filter((form) => form.status === 'draft').length],
    ['Active input types', inputTypes.filter((item) => item.status === 'active').length],
    ['Validations', validations.filter((item) => item.status === 'active').length],
    ['JavaScript events', jsEvents.filter((item) => item.status === 'active').length],
    ['Submissions', submissions.length],
  ]
  return <AdminModuleLayout section="dashboard"><AdminQueryBoundary queries={[inputTypesQuery, validationsQuery, jsEventsQuery, formsQuery, submissionsQuery]}><div className={styles.dashboard}><div className={styles.metricGrid}>{metrics.map(([label, value]) => <Card key={String(label)}><span className={styles.metricValue}>{value}</span><span>{label}</span></Card>)}</div><Card><h2>Build from configuration</h2><p className={styles.muted}>Manage the catalog first, then compose forms from those definitions.</p><div className={styles.quickLinks}><Link to="/admin/form-builder/input-types">Manage input types</Link><Link to="/admin/form-builder/validations">Manage validations</Link><Link to="/admin/form-builder/js-events">Manage JavaScript events</Link><Link to="/admin/form-builder/forms">Open form builder</Link></div></Card></div></AdminQueryBoundary></AdminModuleLayout>
}