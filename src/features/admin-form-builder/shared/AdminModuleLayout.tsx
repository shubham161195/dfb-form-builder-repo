import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import styles from './AdminFormBuilder.module.css'

export type AdminSection = 'dashboard' | 'input-types' | 'validations' | 'js-events' | 'forms' | 'submissions' | 'audit-logs'

const sections: Array<{ label: string; id: AdminSection }> = [
    { label: 'Dashboard', id: 'dashboard' }, { label: 'Input Types', id: 'input-types' },
    { label: 'Validations', id: 'validations' }, { label: 'JavaScript Events', id: 'js-events' }, { label: 'Forms', id: 'forms' },
    // { label: 'Submissions', id: 'submissions' }, { label: 'Audit Logs', id: 'audit-logs' },
]

export function AdminModuleLayout({ section, children }: { section: AdminSection; children: ReactNode }) {
    const active = sections.find((item) => item.id === section)
    return <div className={styles.page}><PageHeader title={active?.label ?? 'Admin'} description="Configuration-driven form operations" /><nav className={styles.tabs} aria-label="Form administration">{sections.map((item) => <Link key={item.id} className={item.id === section ? styles.activeTab : ''} to={`/admin/form-builder/${item.id}`}>{item.label}</Link>)}</nav>{children}</div>
}