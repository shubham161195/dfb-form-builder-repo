import type { ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { Spinner } from '@/components/shared/Spinner'
import styles from './AdminFormBuilder.module.css'

export function AdminQueryBoundary({ queries, children }: { queries: Array<UseQueryResult<unknown, Error>>; children: ReactNode }) {
  const pending = queries.some((query) => query.isLoading)
  const failed = queries.find((query) => query.isError)

  if (pending) return <Card className={styles.queryState}><Spinner size="md" /><p>Loading configuration…</p></Card>
  if (failed) {
    const error = failed.error
    return <Card className={styles.queryState}><h2>Unable to load configuration</h2><p role="alert">{error instanceof Error ? error.message : 'Please try again.'}</p><Button variant="secondary" onClick={() => void Promise.all(queries.map((query) => query.refetch()))}>Retry</Button></Card>
  }
  return children
}