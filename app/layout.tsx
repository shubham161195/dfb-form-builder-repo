import type { ReactNode } from 'react'
import '@/index.css'
import '@/App.css'

export const metadata = {
  title: 'BeCafe Admin',
  description: 'BeCafe dynamic form admin',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
