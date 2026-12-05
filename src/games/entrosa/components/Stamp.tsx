import type { ReactNode } from 'react'

export default function Stamp({ children, tone = 'stamp' }: { children: ReactNode; tone?: 'stamp' | 'accent' }) {
  return <span className={`stamp stamp--${tone}`}>{children}</span>
}
