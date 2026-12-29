import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import styles from './Sidebar.module.css'
import { useMenusTreeQuery } from '@/features/menus/hooks'

type SidebarTreeItem = {
  id: string | number
  name: string
  route: string
  children?: SidebarTreeItem[]
}

export function Sidebar() {
  const treeQuery = useMenusTreeQuery({ active_only: true })
  const treeItems = treeQuery.data ?? []

  // const formBuilderItem: SidebarTreeItem = {
  //   id: 'form-builder',
  //   name: 'Form Builder',
  //   route: '/admin/form-builder/dashboard',
  //   children: [
  //     { id: 'form-builder-input-types', name: 'Input Types', route: '/admin/form-builder/input-types' },
  //     { id: 'form-builder-validations', name: 'Validations', route: '/admin/form-builder/validations' },
  //     { id: 'form-builder-forms', name: 'Forms', route: '/admin/form-builder/forms' },
  //     { id: 'form-builder-submissions', name: 'Submissions', route: '/admin/form-builder/submissions' },
  //     { id: 'form-builder-audit-logs', name: 'Audit Logs', route: '/admin/form-builder/audit-logs' },
  //   ],
  // }
  // const visibleItems = treeItems.some((item) => item.route === formBuilderItem.route) ? treeItems : [formBuilderItem,...treeItems]

  const visibleItems = treeItems;


  return (
    <aside className={styles.sidebar}>
      <nav aria-label="Primary">
        <ul className={styles.list}>
          {visibleItems.map((item) => (
            <SidebarTreeLink key={item.id} item={item} />
          ))}
        </ul>
      </nav>
    </aside>
  )
}

function SidebarTreeLink({ item }: { item: SidebarTreeItem }) {
  const [open, setOpen] = useState(true)
  const hasChildren = Boolean(item.children && item.children.length > 0)

  return (
    <li>
      <div className={styles.itemRow}>
        <NavLink to={item.route} end className={({ isActive }) => [styles.link, isActive ? styles.active : ''].filter(Boolean).join(' ')}>
          {item.name}
        </NavLink>
        {hasChildren ? (
          <button type="button" className={styles.toggle} onClick={() => setOpen((value) => !value)} aria-expanded={open}>
            {open ? '−' : '+'}
          </button>
        ) : null}
      </div>
      {hasChildren && open ? (
        <ul className={styles.subList}>
          {item.children!.map((child) => (
            <SidebarTreeLink key={child.id} item={child} />
          ))}
        </ul>
      ) : null}
    </li>
  )
}
