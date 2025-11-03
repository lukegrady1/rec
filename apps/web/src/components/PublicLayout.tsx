import { PublicNav } from './PublicNav'

interface PublicLayoutProps {
  children: React.ReactNode
  orgSlug?: string
}

export function PublicLayout({ children, orgSlug }: PublicLayoutProps) {
  return (
    <div className="flex h-screen bg-gray-50 dark:bg-neutral-950">
      <PublicNav orgSlug={orgSlug} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
