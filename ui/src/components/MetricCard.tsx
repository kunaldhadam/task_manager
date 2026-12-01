import type { ReactNode } from 'react'

export function MetricCard({
  label,
  value,
  detail,
  icon,
  tone = 'olive',
}: {
  label: string
  value: number | string
  detail: string
  icon: ReactNode
  tone?: 'olive' | 'sage' | 'gold' | 'deep' | 'red'
}) {
  return (
    <article className={`metric-card tone-${tone}`}>
      <div className="metric-top">
        <span className="metric-label">{label}</span>
        <span className="metric-icon">{icon}</span>
      </div>
      <div className="metric-value">{String(value).padStart(2, '0')}</div>
      <div className="metric-detail">{detail}</div>
    </article>
  )
}
