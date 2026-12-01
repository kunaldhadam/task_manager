import { CircleAlert, Clock3 } from 'lucide-react'
import type { TaskListSectionProps } from '../components/TaskListSection'
import { TaskListSection } from '../components/TaskListSection'

export function MyTasksPage({
  assignedCount,
  inProgressCount,
  overdueCount,
  summaryLoading,
  summaryError,
  taskListProps,
}: {
  assignedCount: number | null
  inProgressCount: number | null
  overdueCount: number | null
  summaryLoading: boolean
  summaryError: string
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
      {summaryError && <p className="api-error" role="alert">{summaryError}</p>}
      {assignedCount !== null ? (
        <div className="task-summary-strip">
          <span><strong>{assignedCount}</strong> assigned to you</span>
          <span><Clock3 size={15} /><strong>{inProgressCount}</strong> in progress</span>
          <span className="overdue-summary"><CircleAlert size={15} /><strong>{overdueCount}</strong> overdue</span>
        </div>
      ) : summaryLoading ? (
        <p aria-live="polite" className="loading-message">Loading your task summary…</p>
      ) : null}
      <TaskListSection {...taskListProps} />
    </section>
  )
}
