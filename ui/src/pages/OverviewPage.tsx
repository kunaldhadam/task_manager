import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Clock3,
  ListFilter,
  Plus,
} from 'lucide-react'
import type { Task, TeamMember } from '../types'
import type { ProgressPeriod } from '../types/taskViews'
import { getGreeting } from '../utils/taskUtils'
import { Avatar } from '../components/Avatar'
import { MetricCard } from '../components/MetricCard'
import { TaskTable } from '../components/TaskTable'

const todayLabel = new Intl.DateTimeFormat('en', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
}).format(new Date())

export function OverviewPage({
  tasks,
  members,
  userName,
  previewTasks,
  completedCount,
  inProgressCount,
  overdueCount,
  completionPercent,
  progressPeriod,
  onProgressPeriodChange,
  progressPeriodLabel,
  progressTaskCount,
  progressCompletedCount,
  progressInProgressCount,
  progressToDoCount,
  progressCompletionPercent,
  onCreateTask,
  onViewTeam,
  onEditTask,
  onDeleteTask,
}: {
  tasks: Task[]
  members: TeamMember[]
  userName: string
  previewTasks: Task[]
  completedCount: number
  inProgressCount: number
  overdueCount: number
  completionPercent: number
  progressPeriod: ProgressPeriod
  onProgressPeriodChange: (period: ProgressPeriod) => void
  progressPeriodLabel: string
  progressTaskCount: number
  progressCompletedCount: number
  progressInProgressCount: number
  progressToDoCount: number
  progressCompletionPercent: number
  onCreateTask: () => void
  onViewTeam: () => void
  onEditTask: (task: Task) => void
  onDeleteTask: (task: Task) => void
}) {
  return (
    <section className="page-content">
      <div className="page-heading overview-heading">
        <div>
          <span className="eyebrow">{todayLabel}</span>
          <h1>{getGreeting()}, {userName.split(' ')[0]}</h1>
          <p>Here’s an overview of what’s moving across your workspace.</p>
        </div>
        <button className="primary-button" onClick={onCreateTask} type="button">
          <Plus size={17} /> New task
        </button>
      </div>

      <div className="metrics-grid">
        <MetricCard
          detail="Across your workspace"
          icon={<ListFilter size={17} />}
          label="Total tasks"
          value={tasks.length}
          tone="deep"
        />
        <MetricCard
          detail="Currently moving forward"
          icon={<Clock3 size={17} />}
          label="In progress"
          value={inProgressCount}
          tone="olive"
        />
        <MetricCard
          detail={`${completionPercent}% of all tasks`}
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

      <div className="overview-panels">
        <section className="surface progress-panel">
          <div className="surface-heading">
            <div><h2>Task progress</h2><p>Status of tasks due {progressPeriodLabel}</p></div>
            <label className="period-pill">
              <select
                aria-label="Task progress period"
                onChange={(event) => onProgressPeriodChange(event.target.value as ProgressPeriod)}
                value={progressPeriod}
              >
                <option value="week">This week</option>
                <option value="month">This month</option>
              </select>
              <ChevronDown aria-hidden="true" size={14} />
            </label>
          </div>
          <div className="progress-summary">
            <strong>{progressCompletionPercent}%</strong>
            <span>of tasks due {progressPeriodLabel} completed</span>
          </div>
          <div
            aria-label={`Status breakdown for tasks due ${progressPeriodLabel}: ${progressCompletedCount} completed, ${progressInProgressCount} in progress, ${progressToDoCount} to do`}
            className="progress-track progress-track-stacked"
            role="img"
          >
            <span
              className="progress-segment completed-segment"
              style={{ width: progressTaskCount ? `${(progressCompletedCount / progressTaskCount) * 100}%` : '0%' }}
            />
            <span
              className="progress-segment in-progress-segment"
              style={{ width: progressTaskCount ? `${(progressInProgressCount / progressTaskCount) * 100}%` : '0%' }}
            />
            <span
              className="progress-segment to-do-segment"
              style={{ width: progressTaskCount ? `${(progressToDoCount / progressTaskCount) * 100}%` : '0%' }}
            />
          </div>
          <div className="progress-legend">
            <span><i className="legend-dot completed-dot" />Completed <b>{progressCompletedCount}</b></span>
            <span><i className="legend-dot progress-dot" />In progress <b>{progressInProgressCount}</b></span>
            <span><i className="legend-dot todo-dot" />To do <b>{progressToDoCount}</b></span>
          </div>
        </section>

        <section className="surface workload-panel">
          <div className="surface-heading">
            <div><h2>Team workload</h2><p>Open tasks by assignee</p></div>
            <button className="text-button" onClick={onViewTeam} type="button">
              View team <ChevronRight size={14} />
            </button>
          </div>
          <div className="workload-list">
            {members.map((member) => {
              const memberTasks = tasks.filter(
                (task) => task.assigneeId === member.id && task.status !== 'Completed',
              )
              const progress = tasks.length ? (memberTasks.length / tasks.length) * 100 : 0
              return (
                <div className="workload-row" key={member.id}>
                  <Avatar member={member} size="small" />
                  <span className="workload-name">{member.name}</span>
                  <span className="workload-count">{memberTasks.length} tasks</span>
                  <span aria-label={`${Math.round(progress)}% workload`} className="mini-track">
                    <span style={{ width: `${Math.max(progress * 3, 10)}%` }} />
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      <div className="section-heading">
        <div><h2>Tasks</h2><p>A quick preview of workspace tasks</p></div>
        <button className="text-button" onClick={onViewTeam} type="button">
          View all tasks <ChevronRight size={15} />
        </button>
      </div>
      <section className="surface task-list-surface">
        <TaskTable
          emptyTitle="No tasks in the workspace yet"
          members={members}
          mode="manage"
          onDelete={onDeleteTask}
          onEdit={onEditTask}
          showAssignee
          tasks={previewTasks}
        />
      </section>
    </section>
  )
}
