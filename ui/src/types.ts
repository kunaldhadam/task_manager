export type TaskStatus = 'To do' | 'In progress' | 'Completed'
export type Priority = 'Low' | 'Medium' | 'High'

export interface TeamMember {
  id: string
  name: string
  role: string
  color: string
}

export interface Task {
  id: string
  title: string
  description: string
  priority: Priority
  status: TaskStatus
  assigneeId: string
  dueDate: string
}
