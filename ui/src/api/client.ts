import type { Priority, Task, TaskStatus, TeamMember } from '../types'
import type { ProgressPeriod, SortDirection, SortKey } from '../types/taskViews'

const API_BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api')
  .replace(/\/+$/, '')

export interface ApiTask extends Task {
  assignee?: TeamMember
  createdAt: string
  updatedAt: string
}

export interface TaskPage {
  data: ApiTask[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

export interface TeamWorkload extends TeamMember {
  assignedTasks: number
  openTasks: number
  toDoTasks: number
  inProgressTasks: number
  completedTasks: number
  overdueTasks: number
}

export interface DashboardSummary {
  totalTasks: number
  taskCounts: {
    toDo: number
    inProgress: number
    completed: number
  }
  overdueCount: number
  overdueTasks: ApiTask[]
  taskProgress: {
    period: ProgressPeriod
    dueTaskCount: number
    toDo: number
    inProgress: number
    completed: number
    completionPercent: number
  }
  teamWorkload: TeamWorkload[]
}

export interface TaskQuery {
  page: number
  pageSize: number
  search: string
  status: TaskStatus | 'All statuses'
  priority: Priority | 'All priorities'
  assigneeId: string
  due: 'Any date' | 'Overdue' | 'Due in 7 days' | 'This month'
  sortBy: SortKey
  sortDirection: SortDirection
}

export class ApiRequestError extends Error {
  readonly status: number

  constructor(
    message: string,
    status: number,
  ) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init)
  if (!response.ok) {
    let message = `The API request failed (${response.status}).`
    try {
      const payload: { error?: { message?: string } } = await response.json()
      if (payload.error?.message) message = payload.error.message
    } catch {
      message = `The API returned an unreadable error response (${response.status}).`
    }
    throw new ApiRequestError(message, response.status)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export async function fetchTeamMembers(signal?: AbortSignal) {
  const response = await request<{ data: TeamMember[] }>('/users', { signal })
  return response.data
}

export async function fetchDashboardSummary(period: ProgressPeriod, signal?: AbortSignal) {
  const query = new URLSearchParams({ period })
  const response = await request<{ data: DashboardSummary }>(
    `/dashboard/summary?${query}`,
    { signal },
  )
  return response.data
}

export async function fetchTaskPage(query: TaskQuery, signal?: AbortSignal) {
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
    sortBy: query.sortBy,
    sortOrder: query.sortDirection,
  })
  if (query.search.trim()) params.set('search', query.search.trim())
  if (query.status !== 'All statuses') params.set('status', query.status)
  if (query.priority !== 'All priorities') params.set('priority', query.priority)
  if (query.assigneeId !== 'All members') params.set('assigneeId', query.assigneeId)
  const due = {
    'Any date': 'any',
    Overdue: 'overdue',
    'Due in 7 days': 'dueIn7Days',
    'This month': 'thisMonth',
  }[query.due]
  if (due !== 'any') params.set('due', due)

  return request<TaskPage>(`/tasks?${params}`, { signal })
}

export async function fetchOverviewTasks(signal?: AbortSignal) {
  const params = new URLSearchParams({
    page: '1',
    pageSize: '4',
    sortBy: 'dueDate',
    sortOrder: 'asc',
  })
  const response = await request<TaskPage>(`/tasks?${params}`, { signal })
  return response.data
}

export async function createTask(task: Omit<Task, 'id'>) {
  const response = await request<{ data: ApiTask }>('/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(task),
  })
  return response.data
}

export async function updateTask(id: string, task: Partial<Omit<Task, 'id'>>) {
  const response = await request<{ data: ApiTask }>(`/tasks/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(task),
  })
  return response.data
}

export async function deleteTask(id: string) {
  await request<void>(`/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
