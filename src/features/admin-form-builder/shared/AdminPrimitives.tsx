import type { FormEvent, ReactNode } from 'react'
import styles from './AdminFormBuilder.module.css'

export function Status({ value }: { value: string }) {
  return <span className={[styles.status, value === 'active' || value === 'published' || value === 'received' ? styles.good : styles.neutral].join(' ')}>{value}</span>
}

export function EmptyState({ label }: { label: string }) {
  return <div className={styles.empty}>{label}</div>
}

export function TextField({ label, value, onChange, required, readOnly, type = 'text' }: { label: string; value: string; onChange: (value: string) => void; required?: boolean; readOnly?: boolean; type?: string }) {
  return <label>{label}<input type={type} required={required} readOnly={readOnly} value={value} onChange={(event) => onChange(event.target.value)} /></label>
}

export function EditorForm({ children, onSubmit }: { children: ReactNode; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return <form className={styles.editorForm} onSubmit={onSubmit}>{children}</form>
}