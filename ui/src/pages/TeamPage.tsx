import { CheckCircle2, CircleAlert, ListFilter, Plus, UsersRound } from 'lucide-react'
import type { TeamMember } from '../types'
import type { DashboardSummary } from '../api/client'
import type { TaskListSectionProps } from '../components/TaskListSection'
import { Avatar } from '../components/Avatar'
import { MetricCard } from '../components/MetricCard'
import { TaskListSection } from '../components/TaskListSection'
import { SORT_LABELS } from '../types/taskViews'

export function TeamPage({
  members,
  summary,
  summaryLoading,
  summaryError,
  taskListProps,
  onCreateTask,
}: {
  members: TeamMember[]
  summary: DashboardSummary | null
  summaryLoading: boolean
  summaryError: string
  taskListProps: Extract<TaskListSectionProps, { mode: 'manage' }>
  onCreateTask: () => void
}) {
  return (
    <section className="page-content">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Shared workspace</span>
          <h1>Team</h1>
          <p>See team workloads and every task across the workspace.</p>
        </div>
        <button className="primary-button" onClick={onCreateTask} type="button">
          <Plus size={17} /> New task
        </button>
      </div>
      {summaryError && <p className="api-error" role="alert">{summaryError}</p>}
      {summaryLoading && !summary && <p aria-live="polite" className="loading-message">Loading team summary…</p>}
      {summary && <div className="team-metrics">
        <MetricCard
          detail={`${members.length} active members`}
          icon={<UsersRound size={17} />}
          label="Team members"
          value={members.length}
          tone="deep"
        />
        <MetricCard
          detail="Not yet completed"
          icon={<ListFilter size={17} />}
          label="Open tasks"
          value={summary.taskCounts.toDo + summary.taskCounts.inProgress}
          tone="olive"
        />
        <MetricCard
          detail="Across your team"
          icon={<CheckCircle2 size={17} />}
          label="Completed"
          value={summary.taskCounts.completed}
          tone="sage"
        />
        <MetricCard
          detail="Past their due date"
          icon={<CircleAlert size={17} />}
          label="Overdue"
          value={summary.overdueCount}
          tone="red"
        />
      </div>}
      <div className="section-heading team-section-heading">
        <div><h2>Team members</h2><p>Open tasks assigned to each person</p></div>
      </div>
      {summary && <div className="member-grid">
        {summary.teamWorkload.map((member) => {
          const memberTasks = member.openTasks
          const maxOpenTasks = Math.max(1, ...summary.teamWorkload.map((item) => item.openTasks))
          return (
            <article className="member-card" key={member.id}>
              <div className="member-card-top">
                <Avatar member={member} />
                <div><strong>{member.name}</strong><span>{member.role}</span></div>
                <span className="member-menu" aria-hidden="true">···</span>
              </div>
              <div className="member-stats">
                <span><strong>{memberTasks}</strong> open</span>
                <span><strong>{member.completedTasks}</strong> done</span>
              </div>
              <div className="member-progress">
                <div className="member-progress-label"><span>Open workload</span><strong>{memberTasks}</strong></div>
                <div className="progress-track"><span style={{ width: `${(memberTasks / maxOpenTasks) * 100}%` }} /></div>
              </div>
            </article>
          )
        })}
      </div>}
      <div className="section-heading team-tasks-heading">
        <div><h2>Team tasks</h2><p>All workspace tasks · sorted by {SORT_LABELS[taskListProps.sortBy].toLowerCase()}</p></div>
      </div>
      <TaskListSection {...taskListProps} />
    </section>
  )
}
