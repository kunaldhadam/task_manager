import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleDot,
  Clock3,
  ListFilter,
  Plus,
} from 'lucide-react'
import type { Task } from '../types'
import type { DashboardSummary } from '../api/client'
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
  summary,
  summaryLoading,
  summaryError,
  userName,
  previewTasks,
  previewLoading,
  previewError,
  progressPeriod,
  onProgressPeriodChange,
  progressPeriodLabel,
  onCreateTask,
  onViewTeam,
  onEditTask,
  onDeleteTask,
}: {
  summary: DashboardSummary | null
  summaryLoading: boolean
  summaryError: string
  userName: string
  previewTasks: Task[]
  previewLoading: boolean
  previewError: string
  progressPeriod: ProgressPeriod
  onProgressPeriodChange: (period: ProgressPeriod) => void
  progressPeriodLabel: string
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
          <h1>{getGreeting()}{userName ? `, ${userName.split(' ')[0]}` : ''}</h1>
          <p>Here’s an overview of what’s moving across your workspace.</p>
        </div>
        <button className="primary-button" onClick={onCreateTask} type="button">
          <Plus size={17} /> New task
        </button>
      </div>

      {summaryError && <p className="api-error" role="alert">{summaryError}</p>}
      {summaryLoading && !summary && <p aria-live="polite" className="loading-message">Loading overview…</p>}
      {summary && <div className="metrics-grid">
        <MetricCard
          detail="Across your workspace"
          icon={<ListFilter size={17} />}
          label="Total tasks"
          value={summary.totalTasks}
          tone="deep"
        />
        <MetricCard
          detail="Waiting to be started"
          icon={<CircleDot size={17} />}
          label="To do"
          value={summary.taskCounts.toDo}
          tone="gold"
        />
        <MetricCard
          detail="Currently moving forward"
          icon={<Clock3 size={17} />}
          label="In progress"
          value={summary.taskCounts.inProgress}
          tone="olive"
        />
        <MetricCard
          detail={`${summary.totalTasks
            ? Math.round((summary.taskCounts.completed / summary.totalTasks) * 100)
            : 0}% of all tasks`}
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

      {summary && <div className="overview-panels">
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
            <strong>{summary.taskProgress.completionPercent}%</strong>
            <span>of tasks due {progressPeriodLabel} completed</span>
          </div>
          <div
            aria-label={`Status breakdown for tasks due ${progressPeriodLabel}: ${summary.taskProgress.completed} completed, ${summary.taskProgress.inProgress} in progress, ${summary.taskProgress.toDo} to do`}
            className="progress-track progress-track-stacked"
            role="img"
          >
            <span
              className="progress-segment completed-segment"
              style={{ width: summary.taskProgress.dueTaskCount ? `${(summary.taskProgress.completed / summary.taskProgress.dueTaskCount) * 100}%` : '0%' }}
            />
            <span
              className="progress-segment in-progress-segment"
              style={{ width: summary.taskProgress.dueTaskCount ? `${(summary.taskProgress.inProgress / summary.taskProgress.dueTaskCount) * 100}%` : '0%' }}
            />
            <span
              className="progress-segment to-do-segment"
              style={{ width: summary.taskProgress.dueTaskCount ? `${(summary.taskProgress.toDo / summary.taskProgress.dueTaskCount) * 100}%` : '0%' }}
            />
          </div>
          <div className="progress-legend">
            <span><i className="legend-dot completed-dot" />Completed <b>{summary.taskProgress.completed}</b></span>
            <span><i className="legend-dot progress-dot" />In progress <b>{summary.taskProgress.inProgress}</b></span>
            <span><i className="legend-dot todo-dot" />To do <b>{summary.taskProgress.toDo}</b></span>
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
            {summary.teamWorkload.map((member) => {
              const progress = summary.totalTasks
                ? (member.openTasks / summary.totalTasks) * 100
                : 0
              return (
                <div className="workload-row" key={member.id}>
                  <Avatar member={member} size="small" />
                  <span className="workload-name">{member.name}</span>
                  <span className="workload-count">{member.openTasks} tasks</span>
                  <span aria-label={`${Math.round(progress)}% workload`} className="mini-track">
                    <span style={{ width: `${Math.max(progress * 3, 10)}%` }} />
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      </div>}

      <div className="section-heading">
        <div><h2>Tasks</h2><p>A quick preview of workspace tasks</p></div>
        <button className="text-button" onClick={onViewTeam} type="button">
          View all tasks <ChevronRight size={15} />
        </button>
      </div>
      <section className="surface task-list-surface">
        {previewError && <p className="api-error" role="alert">{previewError}</p>}
        {previewLoading && previewTasks.length === 0 ? (
          <p aria-live="polite" className="loading-message">Loading tasks…</p>
        ) : previewError && previewTasks.length === 0 ? null : (
          <TaskTable
            emptyTitle="No tasks in the workspace yet"
            members={summary?.teamWorkload ?? []}
            mode="manage"
            onDelete={onDeleteTask}
            onEdit={onEditTask}
            showAssignee
            tasks={previewTasks}
          />
        )}
      </section>
    </section>
  )
}
