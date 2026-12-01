import { CheckCircle2, CircleAlert, ListFilter, Plus, UsersRound } from 'lucide-react'
import type { Task, TeamMember } from '../types'
import type { TaskListSectionProps } from '../components/TaskListSection'
import { Avatar } from '../components/Avatar'
import { MetricCard } from '../components/MetricCard'
import { TaskListSection } from '../components/TaskListSection'
import { SORT_LABELS } from '../types/taskViews'

export function TeamPage({
  tasks,
  members,
  completedCount,
  overdueCount,
  taskListProps,
  onCreateTask,
}: {
  tasks: Task[]
  members: TeamMember[]
  completedCount: number
  overdueCount: number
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
      <div className="team-metrics">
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
          value={tasks.filter((task) => task.status !== 'Completed').length}
          tone="olive"
        />
        <MetricCard
          detail="Across your team"
          icon={<CheckCircle2 size={17} />}
          label="Completed"
          value={completedCount}
          tone="sage"
        />
        <MetricCard
          detail="Past their due date"
          icon={<CircleAlert size={17} />}
          label="Overdue"
          value={overdueCount}
          tone="red"
        />
      </div>
      <div className="section-heading team-section-heading">
        <div><h2>Team members</h2><p>Open tasks assigned to each person</p></div>
      </div>
      <div className="member-grid">
        {members.map((member) => {
          const memberTasks = tasks.filter(
            (task) => task.assigneeId === member.id && task.status !== 'Completed',
          )
          const maxOpenTasks = Math.max(
            1,
            ...members.map((teamMember) =>
              tasks.filter(
                (task) => task.assigneeId === teamMember.id && task.status !== 'Completed',
              ).length,
            ),
          )
          return (
            <article className="member-card" key={member.id}>
              <div className="member-card-top">
                <Avatar member={member} />
                <div><strong>{member.name}</strong><span>{member.role}</span></div>
                <span className="member-menu" aria-hidden="true">···</span>
              </div>
              <div className="member-stats">
                <span><strong>{memberTasks.length}</strong> open</span>
                <span><strong>{tasks.filter((task) => task.assigneeId === member.id && task.status === 'Completed').length}</strong> done</span>
              </div>
              <div className="member-progress">
                <div className="member-progress-label"><span>Open workload</span><strong>{memberTasks.length}</strong></div>
                <div className="progress-track"><span style={{ width: `${(memberTasks.length / maxOpenTasks) * 100}%` }} /></div>
              </div>
            </article>
          )
        })}
      </div>
      <div className="section-heading team-tasks-heading">
        <div><h2>Team tasks</h2><p>All workspace tasks · sorted by {SORT_LABELS[taskListProps.sortBy].toLowerCase()}</p></div>
      </div>
      <TaskListSection {...taskListProps} />
    </section>
  )
}
