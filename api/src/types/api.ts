export type ApiTaskStatus = 'To do' | 'In progress' | 'Completed'
export type ApiPriority = 'Low' | 'Medium' | 'High'

export interface TaskListQuery {
  page: number
  pageSize: number
  search?: string
  status?: ApiTaskStatus
  priority?: ApiPriority
  assigneeId?: string
  due?: 'any' | 'overdue' | 'dueIn7Days' | 'thisMonth'
  sortBy: 'dueDate' | 'priority' | 'status' | 'taskName' | 'assignee'
  sortOrder: 'asc' | 'desc'
}

export interface TaskWriteInput {
  title?: string
  description?: string
  status?: ApiTaskStatus
  priority?: ApiPriority
  dueDate?: string
  assigneeId?: string
}

export interface TaskCreateInput {
  title: string
  description: string
  status: ApiTaskStatus
  priority: ApiPriority
  dueDate: string
  assigneeId: string
}

export type DashboardProgressPeriod = 'week' | 'month'
