import type { ReactNode } from 'react'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`animate-fade-up rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-night-800 dark:bg-night-900 ${className}`}
    >
      {children}
    </div>
  )
}
