import { CircleAlert, Clock3 } from 'lucide-react'
import type { TaskListSectionProps } from '../components/TaskListSection'
import { TaskListSection } from '../components/TaskListSection'

export function MyTasksPage({
  assignedCount,
  inProgressCount,
  overdueCount,
  taskListProps,
}: {
  assignedCount: number
  inProgressCount: number
  overdueCount: number
  taskListProps: Extract<TaskListSectionProps, { mode: 'assignee' }>
}) {
  return (
    <section className="page-content">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Personal workspace</span>
          <h1>My Tasks</h1>
          <p>Tasks assigned to you. Update your progress; contact your manager to change task details.</p>
        </div>
      </div>
      <div className="task-summary-strip">
        <span><strong>{assignedCount}</strong> assigned to you</span>
        <span><Clock3 size={15} /><strong>{inProgressCount}</strong> in progress</span>
        <span className="overdue-summary"><CircleAlert size={15} /><strong>{overdueCount}</strong> overdue</span>
      </div>
      <TaskListSection {...taskListProps} />
    </section>
  )
}
