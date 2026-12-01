import {
  CheckCircle2,
  CircleAlert,
  CircleDot,
  Clock3,
  Pencil,
  Trash2,
} from 'lucide-react'
import type { Priority, Task, TaskStatus, TeamMember } from '../types'
import { formatDate, getMember, isOverdue } from '../utils/taskUtils'
import { Avatar } from './Avatar'

function StatusBadge({ status }: { status: TaskStatus }) {
  const Icon =
    status === 'Completed' ? CheckCircle2 : status === 'In progress' ? Clock3 : CircleDot
  return (
    <span className={`status-badge status-${status.toLowerCase().replace(' ', '-')}`}>
      <Icon aria-hidden="true" size={13} />
      {status}
    </span>
  )
}

function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={`priority-badge priority-${priority.toLowerCase()}`}>
      {priority === 'High' && <CircleAlert aria-hidden="true" size={13} />}
      {priority}
    </span>
  )
}

export type TaskTableProps = {
  tasks: Task[]
  members: TeamMember[]
  showAssignee: boolean
  emptyTitle: string
} & (
  | {
      mode: 'manage'
      onEdit: (task: Task) => void
      onDelete: (task: Task) => void
    }
  | {
      mode: 'assignee'
      onStatusChange: (taskId: string, status: TaskStatus) => void
    }
)

export function TaskTable(props: TaskTableProps) {
  const { tasks, members, showAssignee, emptyTitle } = props

  if (tasks.length === 0) {
    return (
      <div className="empty-state">
        <span className="empty-icon"><CheckCircle2 size={22} /></span>
        <strong>{emptyTitle}</strong>
        <span>Try changing your search or filters.</span>
      </div>
    )
  }

  return (
    <div className="table-scroll">
      <table className="task-table">
        <thead>
          <tr>
            <th scope="col">Task</th>
            <th scope="col">Priority</th>
            {showAssignee && <th scope="col">Assignee</th>}
            <th scope="col">Due date</th>
            <th scope="col">Status</th>
            {props.mode === 'manage' && <th scope="col">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => {
            const assignee = getMember(task.assigneeId, members)
            const overdue = isOverdue(task)
            return (
              <tr className={overdue ? 'row-overdue' : undefined} key={task.id}>
                <td>
                  <span className="task-name">{task.title}</span>
                  {task.description && <span className="task-description">{task.description}</span>}
                </td>
                <td><PriorityBadge priority={task.priority} /></td>
                {showAssignee && (
                  <td>
                    {assignee ? (
                      <span className="assignee-cell">
                        <Avatar member={assignee} size="small" />
                        {assignee.name}
                      </span>
                    ) : (
                      <span className="muted">Unassigned</span>
                    )}
                  </td>
                )}
                <td>
                  <span className={`due-date${overdue ? ' overdue' : ''}`}>
                    {overdue && <CircleAlert aria-hidden="true" size={14} />}
                    {overdue ? `Overdue · ${formatDate(task.dueDate)}` : formatDate(task.dueDate)}
                  </span>
                </td>
                <td>
                  {props.mode === 'manage' ? (
                    <StatusBadge status={task.status} />
                  ) : (
                    <select
                      aria-label={`Update status for ${task.title}`}
                      className={`status-update-select status-${task.status.toLowerCase().replace(' ', '-')}`}
                      onChange={(event) =>
                        props.onStatusChange(task.id, event.target.value as TaskStatus)
                      }
                      value={task.status}
                    >
                      <option>To do</option>
                      <option>In progress</option>
                      <option>Completed</option>
                    </select>
                  )}
                </td>
                {props.mode === 'manage' && (
                  <td>
                    <div className="task-row-actions">
                      <button
                        aria-label={`Edit ${task.title}`}
                        className="row-action-button"
                        onClick={() => props.onEdit(task)}
                        title="Edit task"
                        type="button"
                      >
                        <Pencil aria-hidden="true" size={16} />
                      </button>
                      <button
                        aria-label={`Delete ${task.title}`}
                        className="row-action-button delete-action"
                        onClick={() => props.onDelete(task)}
                        title="Delete task"
                        type="button"
                      >
                        <Trash2 aria-hidden="true" size={16} />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
