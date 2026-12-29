import type { ColumnDef } from '@tanstack/react-table'
import type { LoginHistory } from '@/features/login-histories/types'

export function createLoginHistoryColumns(): ColumnDef<LoginHistory>[] {
  return [
    {
      accessorKey: 'user_id',
      header: 'User id',
    },
    {
      accessorKey: 'status',
      header: 'Status',
    },
    {
      accessorKey: 'from',
      header: 'From',
    },
    {
      accessorKey: 'to',
      header: 'To',
    },
  ]
}
