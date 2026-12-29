'use client'

import dynamic from 'next/dynamic'

const AppProviders = dynamic(
  () => import('@/app/providers').then((mod) => mod.AppProviders),
  { ssr: false },
)

export default function CatchAllPage() {
  return <AppProviders />
}
