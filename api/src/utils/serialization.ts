import { Priority, TaskStatus, type Task, type User } from '@prisma/client'
import type { ApiPriority, ApiTaskStatus } from '../types/api.js'

const statusLabels: Record<TaskStatus, string> = {
  [TaskStatus.TODO]: 'To do',
  [TaskStatus.IN_PROGRESS]: 'In progress',
  [TaskStatus.COMPLETED]: 'Completed',
}

const priorityLabels: Record<Priority, string> = {
  [Priority.LOW]: 'Low',
  [Priority.MEDIUM]: 'Medium',
  [Priority.HIGH]: 'High',
}

export function serializeUser(user: User) {
  return {
    id: user.id,
    name: user.name,
    role: user.role,
    color: user.color,
  }
}

export function serializeTask(task: Task & { assignee?: User }) {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: statusLabels[task.status],
    priority: priorityLabels[task.priority],
    dueDate: task.dueDate.toISOString().slice(0, 10),
    assigneeId: task.assigneeId,
    ...(task.assignee ? { assignee: serializeUser(task.assignee) } : {}),
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  }
}

export function toDatabaseStatus(status: ApiTaskStatus) {
  switch (status) {
    case 'To do': return TaskStatus.TODO
    case 'In progress': return TaskStatus.IN_PROGRESS
    case 'Completed': return TaskStatus.COMPLETED
  }
}

export function toDatabasePriority(priority: ApiPriority) {
  switch (priority) {
    case 'Low': return Priority.LOW
    case 'Medium': return Priority.MEDIUM
    case 'High': return Priority.HIGH
  }
}
