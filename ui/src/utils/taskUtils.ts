import type { Task, TeamMember } from '../types'
import type { ProgressPeriod, SortDirection, SortKey } from '../types/taskViews'

export function getGreeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 5 || hour >= 18) return 'Good evening'
  if (hour < 12) return 'Good morning'
  return 'Good afternoon'
}

export function startOfToday() {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date
}

export function parseDate(date: string) {
  return new Date(`${date}T00:00:00`)
}

export function getProgressPeriodRange(period: ProgressPeriod, currentDate = new Date()) {
  if (period === 'week') {
    const start = new Date(currentDate)
    start.setHours(0, 0, 0, 0)
    const daysSinceMonday = (start.getDay() + 6) % 7
    start.setDate(start.getDate() - daysSinceMonday)
    const end = new Date(start)
    end.setDate(end.getDate() + 7)
    return { start, end }
  }

  return {
    start: new Date(currentDate.getFullYear(), currentDate.getMonth(), 1),
    end: new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1),
  }
}

export function isOverdue(task: Task) {
  return task.status !== 'Completed' && parseDate(task.dueDate) < startOfToday()
}

export function formatDate(date: string) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(
    parseDate(date),
  )
}

export function getInitials(name: string) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

export function getMember(memberId: string, members: TeamMember[]) {
  return members.find((member) => member.id === memberId)
}

export function getSortDirectionLabel(sortBy: SortKey, direction: SortDirection) {
  if (sortBy === 'dueDate') return direction === 'asc' ? 'earliest first' : 'latest first'
  if (sortBy === 'priority') return direction === 'asc' ? 'high to low' : 'low to high'
  if (sortBy === 'status') return direction === 'asc' ? 'to do to completed' : 'completed to do'
  return direction === 'asc' ? 'A to Z' : 'Z to A'
}
