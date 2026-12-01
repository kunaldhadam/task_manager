import type { CSSProperties } from 'react'
import type { TeamMember } from '../types'
import { getInitials } from '../utils/taskUtils'

export function Avatar({ member, size = 'normal' }: {
  member: TeamMember
  size?: 'normal' | 'small'
}) {
  return (
    <span
      className={`avatar${size === 'small' ? ' avatar-small' : ''}`}
      style={{ '--avatar-color': member.color } as CSSProperties}
      aria-hidden="true"
    >
      {getInitials(member.name)}
    </span>
  )
}
