'use client'

import { cn } from '@/lib/utils'
import { createContext, useContext, useState } from 'react'

interface TabsContextValue {
  active: string
  setActive: (id: string) => void
}

const TabsContext = createContext<TabsContextValue | null>(null)

function useTabs() {
  const ctx = useContext(TabsContext)
  if (!ctx) throw new Error('Tabs components must be used inside <Tabs>')
  return ctx
}

interface TabsProps {
  defaultTab: string
  children: React.ReactNode
  className?: string
}

export function Tabs({ defaultTab, children, className }: TabsProps) {
  const [active, setActive] = useState(defaultTab)
  return (
    <TabsContext.Provider value={{ active, setActive }}>
      <div className={className}>{children}</div>
    </TabsContext.Provider>
  )
}

interface TabListProps {
  children: React.ReactNode
  className?: string
}

export function TabList({ children, className }: TabListProps) {
  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex items-center gap-px p-[3px]',
        'bg-surface border border-rule rounded-[8px]',
        className,
      )}
    >
      {children}
    </div>
  )
}

interface TabProps {
  id: string
  children: React.ReactNode
}

export function Tab({ id, children }: TabProps) {
  const { active, setActive } = useTabs()
  const isActive = active === id

  return (
    <button
      role="tab"
      aria-selected={isActive}
      onClick={() => setActive(id)}
      className={cn(
        'px-[14px] py-[5px] rounded-[6px] text-sm transition-all duration-100 cursor-pointer outline-none',
        isActive
          ? 'bg-white text-ink font-medium border border-rule shadow-sm'
          : 'text-ink-2 hover:text-ink',
      )}
    >
      {children}
    </button>
  )
}

interface TabPanelProps {
  id: string
  children: React.ReactNode
  className?: string
}

export function TabPanel({ id, children, className }: TabPanelProps) {
  const { active } = useTabs()
  if (active !== id) return null
  return (
    <div role="tabpanel" className={className}>
      {children}
    </div>
  )
}
