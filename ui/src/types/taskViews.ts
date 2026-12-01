import type { Priority, TaskStatus } from '../types'

export type Page = 'overview' | 'my-tasks' | 'team'
export type ProgressPeriod = 'week' | 'month'
export type DueFilter = 'Any date' | 'Overdue' | 'Due in 7 days' | 'This month'
export type SortDirection = 'asc' | 'desc'
export type SortKey = 'dueDate' | 'priority' | 'status' | 'taskName' | 'assignee'

export interface Filters {
  status: TaskStatus | 'All statuses'
  priority: Priority | 'All priorities'
  assigneeId: string
  due: DueFilter
}

export const PAGE_SIZE = 8

export const EMPTY_FILTERS: Filters = {
  status: 'All statuses',
  priority: 'All priorities',
  assigneeId: 'All members',
  due: 'Any date',
}

export const SORT_LABELS: Record<SortKey, string> = {
  dueDate: 'Due date',
  priority: 'Priority',
  status: 'Status',
  taskName: 'Task name',
  assignee: 'Assignee',
}

export const PRIORITY_ORDER: Record<Priority, number> = { High: 0, Medium: 1, Low: 2 }

export const STATUS_ORDER: Record<TaskStatus, number> = {
  'To do': 0,
  'In progress': 1,
  Completed: 2,
}
