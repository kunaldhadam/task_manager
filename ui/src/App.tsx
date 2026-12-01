import { useMemo, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleDot,
  Clock3,
  LayoutDashboard,
  ListFilter,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  UsersRound,
  X,
} from 'lucide-react'
import { currentUser, initialTasks, teamMembers } from './data/mockData'
import type { Priority, Task, TaskStatus, TeamMember } from './types'
import './App.css'

type Page = 'overview' | 'my-tasks' | 'team'
type ProgressPeriod = 'week' | 'month'
type DueFilter = 'Any date' | 'Overdue' | 'Due in 7 days' | 'This month'
type SortDirection = 'asc' | 'desc'
type SortKey = 'dueDate' | 'priority' | 'status' | 'taskName' | 'assignee'

interface Filters {
  status: TaskStatus | 'All statuses'
  priority: Priority | 'All priorities'
  assigneeId: string
  due: DueFilter
}
const PAGE_PATHS: Record<Page, string> = {
  overview: '/',
  'my-tasks': '/my-tasks',
  team: '/team',
}
const PATH_PAGES: Record<string, Page> = {
  '/': 'overview',
  '/my-tasks': 'my-tasks',
  '/team': 'team',
}
const todayLabel = new Intl.DateTimeFormat('en', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
}).format(new Date())

function getGreeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 5 || hour >= 18) return 'Good evening'
  if (hour < 12) return 'Good morning'
  return 'Good afternoon'
}

const PAGE_SIZE = 8
const EMPTY_FILTERS: Filters = {
  status: 'All statuses',
  priority: 'All priorities',
  assigneeId: 'All members',
  due: 'Any date',
}
const SORT_LABELS: Record<SortKey, string> = {
  dueDate: 'Due date',
  priority: 'Priority',
  status: 'Status',
  taskName: 'Task name',
  assignee: 'Assignee',
}
const PRIORITY_ORDER: Record<Priority, number> = { High: 0, Medium: 1, Low: 2 }
const STATUS_ORDER: Record<TaskStatus, number> = {
  'To do': 0,
  'In progress': 1,
  Completed: 2,
}

function getSortDirectionLabel(sortBy: SortKey, direction: SortDirection) {
  if (sortBy === 'dueDate') return direction === 'asc' ? 'earliest first' : 'latest first'
  if (sortBy === 'priority') return direction === 'asc' ? 'high to low' : 'low to high'
  if (sortBy === 'status') return direction === 'asc' ? 'to do to completed' : 'completed to do'
  return direction === 'asc' ? 'A to Z' : 'Z to A'
}

function startOfToday() {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date
}

function parseDate(date: string) {
  return new Date(`${date}T00:00:00`)
}

function getProgressPeriodRange(period: ProgressPeriod, currentDate = new Date()) {
  if (period === 'week') {
    const start = new Date(currentDate)
    start.setHours(0, 0, 0, 0)
    const daysSinceMonday = (start.getDay() + 6) % 7
    start.setDate(start.getDate() - daysSinceMonday)
    const end = new Date(start)
    end.setDate(end.getDate() + 7)
    return { start, end }
  }

  return {
    start: new Date(currentDate.getFullYear(), currentDate.getMonth(), 1),
    end: new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1),
  }
}

function isOverdue(task: Task) {
  return task.status !== 'Completed' && parseDate(task.dueDate) < startOfToday()
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(
    parseDate(date),
  )
}

function getInitials(name: string) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function getMember(memberId: string, members: TeamMember[]) {
  return members.find((member) => member.id === memberId)
}

function Sidebar({
  activePage,
  onNavigate,
}: {
  activePage: Page
  onNavigate: (page: Page) => void
}) {
  const navigation: { id: Page; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'my-tasks', label: 'My Tasks', icon: CheckCircle2 },
    { id: 'team', label: 'Team', icon: UsersRound },
  ]

  return (
    <aside className="sidebar">
      <button
        aria-label="Task Manager"
        className="brand"
        onClick={() => onNavigate('overview')}
        type="button"
      >
        <span className="brand-mark"><Check size={17} strokeWidth={3} /></span>
        <span>Task Manager</span>
      </button>
      <div className="nav-caption">Workspace</div>
      <nav className="primary-nav" aria-label="Main navigation">
        {navigation.map(({ id, label, icon: Icon }) => (
          <button
            aria-label={label}
            className={`nav-item${activePage === id ? ' active' : ''}`}
            key={id}
            onClick={() => onNavigate(id)}
            title={label}
            type="button"
          >
            <Icon aria-hidden="true" size={18} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-note">
        <span className="sidebar-note-icon"><CircleCheckIcon /></span>
        <strong>Keep the team in sync</strong>
        <span>Small steps make big work feel manageable.</span>
      </div>
      <div className="sidebar-profile">
        <Avatar member={currentUser} />
        <div className="profile-copy">
          <strong>{currentUser.name}</strong>
          <span>Workspace owner</span>
        </div>
        <ChevronDown size={16} aria-hidden="true" />
      </div>
    </aside>
  )
}

function CircleCheckIcon() {
  return <CheckCircle2 size={18} aria-hidden="true" />
}

function Avatar({ member, size = 'normal' }: { member: TeamMember; size?: 'normal' | 'small' }) {
  return (
    <span
      className={`avatar${size === 'small' ? ' avatar-small' : ''}`}
      style={{ '--avatar-color': member.color } as CSSProperties}
      aria-hidden="true"
    >
      {getInitials(member.name)}
    </span>
  )
}

function MetricCard({
  label,
  value,
  detail,
  icon,
  tone = 'olive',
}: {
  label: string
  value: number | string
  detail: string
  icon: ReactNode
  tone?: 'olive' | 'sage' | 'gold' | 'deep' | 'red'
}) {
  return (
    <article className={`metric-card tone-${tone}`}>
      <div className="metric-top">
        <span className="metric-label">{label}</span>
        <span className="metric-icon">{icon}</span>
      </div>
      <div className="metric-value">{String(value).padStart(2, '0')}</div>
      <div className="metric-detail">{detail}</div>
    </article>
  )
}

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

type TaskTableProps = {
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

function TaskTable(props: TaskTableProps) {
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

function FilterPanel({
  filters,
  onChange,
  members,
  includeAssignee,
  onClear,
}: {
  filters: Filters
  onChange: (filters: Filters) => void
  members: TeamMember[]
  includeAssignee: boolean
  onClear: () => void
}) {
  return (
    <div className="filter-panel">
      <div className="filter-panel-heading">
        <strong>Filter tasks</strong>
        <button className="text-button" onClick={onClear} type="button">Clear all</button>
      </div>
      <label className="filter-field">
        <span>Status</span>
        <select
          value={filters.status}
          onChange={(event) =>
            onChange({ ...filters, status: event.target.value as Filters['status'] })
          }
        >
          <option>All statuses</option>
          <option>To do</option>
          <option>In progress</option>
          <option>Completed</option>
        </select>
      </label>
      <label className="filter-field">
        <span>Priority</span>
        <select
          value={filters.priority}
          onChange={(event) =>
            onChange({ ...filters, priority: event.target.value as Filters['priority'] })
          }
        >
          <option>All priorities</option>
          <option>High</option>
          <option>Medium</option>
          <option>Low</option>
        </select>
      </label>
      {includeAssignee && (
        <label className="filter-field">
          <span>Assignee</span>
          <select
            value={filters.assigneeId}
            onChange={(event) => onChange({ ...filters, assigneeId: event.target.value })}
          >
            <option>All members</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>{member.name}</option>
            ))}
          </select>
        </label>
      )}
      <label className="filter-field">
        <span>Due date</span>
        <select
          value={filters.due}
          onChange={(event) =>
            onChange({ ...filters, due: event.target.value as DueFilter })
          }
        >
          <option>Any date</option>
          <option>Overdue</option>
          <option>Due in 7 days</option>
          <option>This month</option>
        </select>
      </label>
    </div>
  )
}

function SortControls({
  sortBy,
  sortDirection,
  includeAssignee,
  onSortByChange,
  onDirectionToggle,
}: {
  sortBy: SortKey
  sortDirection: SortDirection
  includeAssignee: boolean
  onSortByChange: (sortBy: SortKey) => void
  onDirectionToggle: () => void
}) {
  const directionLabel = getSortDirectionLabel(sortBy, sortDirection)
  return (
    <div className="sort-controls">
      <label className="secondary-button sort-select-wrap">
        <ArrowUpDown aria-hidden="true" size={16} />
        <select
          aria-label="Sort tasks by"
          className="sort-select"
          onChange={(event) => onSortByChange(event.target.value as SortKey)}
          value={sortBy}
        >
          <option value="dueDate">Due date</option>
          <option value="priority">Priority</option>
          <option value="status">Status</option>
          <option value="taskName">Task name</option>
          {includeAssignee && <option value="assignee">Assignee</option>}
        </select>
        <ChevronDown aria-hidden="true" size={14} />
      </label>
      <button
        aria-label={`Sort ${SORT_LABELS[sortBy]} ${sortDirection === 'asc' ? 'descending' : 'ascending'}`}
        className="secondary-button sort-direction-button"
        onClick={onDirectionToggle}
        title={`${directionLabel}; click to reverse`}
        type="button"
      >
        {sortDirection === 'asc' ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
      </button>
    </div>
  )
}

function Pagination({
  page,
  pageCount,
  total,
  pageSize,
  onPageChange,
}: {
  page: number
  pageCount: number
  total: number
  pageSize: number
  onPageChange: (page: number) => void
}) {
  if (pageCount <= 1) return null
  const firstItem = (page - 1) * pageSize + 1
  const lastItem = Math.min(page * pageSize, total)
  return (
    <div className="pagination">
      <span>Showing {firstItem}–{lastItem} of {total} tasks</span>
      <div className="page-controls">
        <button
          aria-label="Previous page"
          className="page-button"
          disabled={page === 1}
          onClick={() => onPageChange(page - 1)}
          type="button"
        >
          <ChevronLeft size={16} />
        </button>
        {Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNumber) => (
          <button
            aria-current={pageNumber === page ? 'page' : undefined}
            className={`page-button${pageNumber === page ? ' current' : ''}`}
            key={pageNumber}
            onClick={() => onPageChange(pageNumber)}
            type="button"
          >
            {pageNumber}
          </button>
        ))}
        <button
          aria-label="Next page"
          className="page-button"
          disabled={page === pageCount}
          onClick={() => onPageChange(page + 1)}
          type="button"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}

function TaskModal({
  task,
  members,
  onClose,
  onSave,
}: {
  task?: Task
  members: TeamMember[]
  onClose: () => void
  onSave: (task: Omit<Task, 'id'>) => void
}) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [assigneeId, setAssigneeId] = useState(task?.assigneeId ?? currentUser.id)
  const [priority, setPriority] = useState<Priority>(task?.priority ?? 'Medium')
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'To do')
  const [dueDate, setDueDate] = useState(task?.dueDate ?? '')
  const isEditing = task !== undefined

  function submitTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSave({
      title: title.trim(),
      description: description.trim(),
      assigneeId,
      priority,
      status,
      dueDate,
    })
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section aria-labelledby="new-task-title" aria-modal="true" className="task-modal" role="dialog">
        <div className="modal-heading">
          <div>
            <span className="eyebrow">{isEditing ? 'Update workspace task' : 'Workspace task'}</span>
            <h2 id="new-task-title">{isEditing ? 'Edit task' : 'Create a task'}</h2>
          </div>
          <button aria-label="Close dialog" className="icon-button" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={submitTask}>
          <label className="form-field">
            <span>Task name</span>
            <input
              autoFocus
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Prepare project update"
              required
              value={title}
            />
          </label>
          <label className="form-field">
            <span>Description <small>Optional</small></span>
            <textarea
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Add a little more context"
              rows={3}
              value={description}
            />
          </label>
          <div className="form-grid">
            <label className="form-field">
              <span>Assignee</span>
              <select value={assigneeId} onChange={(event) => setAssigneeId(event.target.value)}>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>{member.name}</option>
                ))}
              </select>
            </label>
            <label className="form-field">
              <span>Priority</span>
              <select
                value={priority}
                onChange={(event) => setPriority(event.target.value as Priority)}
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>
            </label>
            {isEditing && (
              <label className="form-field">
                <span>Status</span>
                <select value={status} onChange={(event) => setStatus(event.target.value as TaskStatus)}>
                  <option>To do</option>
                  <option>In progress</option>
                  <option>Completed</option>
                </select>
              </label>
            )}
          </div>
          <label className="form-field">
            <span>Due date</span>
            <input
              onChange={(event) => setDueDate(event.target.value)}
              required
              type="date"
              value={dueDate}
            />
          </label>
          <div className="modal-actions">
            <button className="secondary-button" onClick={onClose} type="button">Cancel</button>
            <button className="primary-button" type="submit">
              {isEditing ? <CheckCircle2 size={16} /> : <Plus size={16} />}
              {isEditing ? 'Save changes' : 'Create task'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

function DeleteTaskDialog({
  task,
  onCancel,
  onConfirm,
}: {
  task: Task
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onCancel()
    }}>
      <section aria-labelledby="delete-task-title" aria-modal="true" className="confirm-dialog" role="dialog">
        <span className="confirm-icon"><Trash2 size={20} /></span>
        <h2 id="delete-task-title">Delete this task?</h2>
        <p><strong>{task.title}</strong> will be removed from the current demo list.</p>
        <div className="modal-actions">
          <button className="secondary-button" onClick={onCancel} type="button">Cancel</button>
          <button className="danger-button" onClick={onConfirm} type="button">
            <Trash2 size={15} /> Delete task
          </button>
        </div>
      </section>
    </div>
  )
}

function App() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const activePage = PATH_PAGES[pathname] ?? 'overview'
  const [tasks, setTasks] = useState<Task[]>(initialTasks)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const [filterOpen, setFilterOpen] = useState(false)
  const [sortBy, setSortBy] = useState<SortKey>('dueDate')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [progressPeriod, setProgressPeriod] = useState<ProgressPeriod>('month')
  const [currentPage, setCurrentPage] = useState(1)
  const [createTaskOpen, setCreateTaskOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [deletingTask, setDeletingTask] = useState<Task | null>(null)

  const completedCount = tasks.filter((task) => task.status === 'Completed').length
  const inProgressCount = tasks.filter((task) => task.status === 'In progress').length
  const overdueCount = tasks.filter(isOverdue).length
  const completionPercent = tasks.length
    ? Math.round((completedCount / tasks.length) * 100)
    : 0

  const progressTasks = useMemo(() => {
    const { start, end } = getProgressPeriodRange(progressPeriod)
    return tasks.filter((task) => {
      const dueDate = parseDate(task.dueDate)
      return dueDate >= start && dueDate < end
    })
  }, [progressPeriod, tasks])
  const progressCompletedCount = progressTasks.filter((task) => task.status === 'Completed').length
  const progressInProgressCount = progressTasks.filter((task) => task.status === 'In progress').length
  const progressToDoCount = progressTasks.length - progressCompletedCount - progressInProgressCount
  const progressCompletionPercent = progressTasks.length
    ? Math.round((progressCompletedCount / progressTasks.length) * 100)
    : 0
  const progressPeriodLabel = progressPeriod === 'week' ? 'this week' : 'this month'

  const tasksForPage = useMemo(() => {
    const query = search.trim().toLowerCase()
    const today = startOfToday()
    const weekAhead = new Date(today)
    weekAhead.setDate(weekAhead.getDate() + 7)
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)
    const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 1)

    return tasks
      .filter((task) => activePage === 'team' || task.assigneeId === currentUser.id)
      .filter((task) => {
        if (!query) return true
        const member = getMember(task.assigneeId, teamMembers)
        return (
          task.title.toLowerCase().includes(query) ||
          task.description.toLowerCase().includes(query) ||
          member?.name.toLowerCase().includes(query)
        )
      })
      .filter((task) => filters.status === 'All statuses' || task.status === filters.status)
      .filter((task) => filters.priority === 'All priorities' || task.priority === filters.priority)
      .filter((task) => filters.assigneeId === 'All members' || task.assigneeId === filters.assigneeId)
      .filter((task) => {
        if (filters.due === 'Any date') return true
        const dueDate = parseDate(task.dueDate)
        if (filters.due === 'Overdue') return isOverdue(task)
        if (filters.due === 'Due in 7 days') {
          return task.status !== 'Completed' && dueDate >= today && dueDate <= weekAhead
        }
        return dueDate >= monthStart && dueDate < monthEnd
      })
      .sort((first, second) => {
        const firstAssignee = getMember(first.assigneeId, teamMembers)?.name ?? ''
        const secondAssignee = getMember(second.assigneeId, teamMembers)?.name ?? ''
        const comparison =
          sortBy === 'dueDate'
            ? first.dueDate.localeCompare(second.dueDate)
            : sortBy === 'priority'
              ? PRIORITY_ORDER[first.priority] - PRIORITY_ORDER[second.priority]
              : sortBy === 'status'
                ? STATUS_ORDER[first.status] - STATUS_ORDER[second.status]
                : sortBy === 'taskName'
                  ? first.title.localeCompare(second.title)
                  : firstAssignee.localeCompare(secondAssignee)
        if (comparison === 0) return first.dueDate.localeCompare(second.dueDate)
        return sortDirection === 'asc' ? comparison : -comparison
      })
  }, [activePage, filters, search, sortBy, sortDirection, tasks])

  const pageCount = Math.ceil(tasksForPage.length / PAGE_SIZE)
  const visibleTasks = tasksForPage.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const overviewQuery = search.trim().toLowerCase()
  const overviewPreviewTasks = tasks
    .filter((task) => {
      if (!overviewQuery) return true
      const assignee = getMember(task.assigneeId, teamMembers)
      return (
        task.title.toLowerCase().includes(overviewQuery) ||
        task.description.toLowerCase().includes(overviewQuery) ||
        assignee?.name.toLowerCase().includes(overviewQuery)
      )
    })
    .sort((first, second) => first.dueDate.localeCompare(second.dueDate))
    .slice(0, 4)
  const activeFilters = Object.values(filters).some(
    (value) => !['All statuses', 'All priorities', 'All members', 'Any date'].includes(value),
  )

  function updateFilters(nextFilters: Filters) {
    setFilters(nextFilters)
    setCurrentPage(1)
  }

  function changePage(page: Page) {
    navigate(PAGE_PATHS[page])
    if (page !== 'team' && sortBy === 'assignee') setSortBy('dueDate')
    setSearch('')
    setFilters(EMPTY_FILTERS)
    setCurrentPage(1)
    setFilterOpen(false)
  }

  function createTask(task: Omit<Task, 'id'>) {
    setTasks((currentTasks) => [{ ...task, id: crypto.randomUUID() }, ...currentTasks])
    setCreateTaskOpen(false)
    changePage('team')
  }

  function updateTask(updatedFields: Omit<Task, 'id'>) {
    if (!editingTask) return
    setTasks((currentTasks) =>
      currentTasks.map((task) =>
        task.id === editingTask.id ? { ...task, ...updatedFields } : task,
      ),
    )
    setEditingTask(null)
    setCurrentPage(1)
  }

  function deleteTask() {
    if (!deletingTask) return
    setTasks((currentTasks) => currentTasks.filter((task) => task.id !== deletingTask.id))
    setDeletingTask(null)
    setCurrentPage(1)
  }

  function updateTaskStatus(taskId: string, status: TaskStatus) {
    setTasks((currentTasks) =>
      currentTasks.map((task) => task.id === taskId ? { ...task, status } : task),
    )
  }

  function openEditTask(task: Task) {
    setCreateTaskOpen(false)
    setEditingTask(task)
  }

  const pageLabels: Record<Page, string> = {
    overview: 'Overview',
    'my-tasks': 'My Tasks',
    team: 'Team',
  }

  if (!PATH_PAGES[pathname]) return <Navigate to="/" replace />

  return (
    <div className="app-shell">
      <Sidebar activePage={activePage} onNavigate={changePage} />
      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span><span className="breadcrumb-separator">/</span>
            <strong>{pageLabels[activePage]}</strong>
          </div>
          <div className="topbar-actions">
            <div className="user-chip">
              <Avatar member={currentUser} size="small" />
              <span>{currentUser.name}</span>
              <ChevronDown size={14} aria-hidden="true" />
            </div>
          </div>
        </header>

        {activePage === 'overview' && (
          <section className="page-content">
            <div className="page-heading overview-heading">
              <div>
                <span className="eyebrow">{todayLabel}</span>
                <h1>{getGreeting()}, {currentUser.name.split(' ')[0]}</h1>
                <p>Here’s an overview of what’s moving across your workspace.</p>
              </div>
              <button className="primary-button" onClick={() => setCreateTaskOpen(true)} type="button">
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
                      onChange={(event) => setProgressPeriod(event.target.value as ProgressPeriod)}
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
                    style={{ width: progressTasks.length ? `${(progressCompletedCount / progressTasks.length) * 100}%` : '0%' }}
                  />
                  <span
                    className="progress-segment in-progress-segment"
                    style={{ width: progressTasks.length ? `${(progressInProgressCount / progressTasks.length) * 100}%` : '0%' }}
                  />
                  <span
                    className="progress-segment to-do-segment"
                    style={{ width: progressTasks.length ? `${(progressToDoCount / progressTasks.length) * 100}%` : '0%' }}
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
                  <button className="text-button" onClick={() => changePage('team')} type="button">
                    View team <ChevronRight size={14} />
                  </button>
                </div>
                <div className="workload-list">
                  {teamMembers.map((member) => {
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
              <button className="text-button" onClick={() => changePage('team')} type="button">
                View all tasks <ChevronRight size={15} />
              </button>
            </div>
            <section className="surface task-list-surface">
              <TaskTable
                emptyTitle="No tasks in the workspace yet"
                members={teamMembers}
                mode="manage"
                onDelete={setDeletingTask}
                onEdit={openEditTask}
                showAssignee
                tasks={overviewPreviewTasks}
              />
            </section>
          </section>
        )}

        {activePage === 'my-tasks' && (
          <section className="page-content">
            <div className="page-heading">
              <div>
                <span className="eyebrow">Personal workspace</span>
                <h1>My Tasks</h1>
                <p>Tasks assigned to you. Update your progress; contact your manager to change task details.</p>
              </div>
            </div>
            <div className="task-summary-strip">
              <span><strong>{tasks.filter((task) => task.assigneeId === currentUser.id).length}</strong> assigned to you</span>
              <span><Clock3 size={15} /><strong>{tasks.filter((task) => task.assigneeId === currentUser.id && task.status === 'In progress').length}</strong> in progress</span>
              <span className="overdue-summary"><CircleAlert size={15} /><strong>{tasks.filter((task) => task.assigneeId === currentUser.id && isOverdue(task)).length}</strong> overdue</span>
            </div>
            <section className="surface task-list-surface">
              <div className="list-toolbar">
                <label className="list-search">
                  <Search size={16} aria-hidden="true" />
                  <input
                    aria-label="Search my tasks"
                    onChange={(event) => {
                      setSearch(event.target.value)
                      setCurrentPage(1)
                    }}
                    placeholder="Search my tasks"
                    value={search}
                  />
                </label>
                <div className="toolbar-actions">
                  <div className="filter-control">
                    <button
                      aria-expanded={filterOpen}
                      className={`secondary-button${activeFilters ? ' selected' : ''}`}
                      onClick={() => setFilterOpen((open) => !open)}
                      type="button"
                    >
                      <SlidersHorizontal size={15} /> Filter {activeFilters && <span className="filter-indicator" />} <ChevronDown size={14} />
                    </button>
                    {filterOpen && (
                      <FilterPanel
                        filters={filters}
                        includeAssignee={false}
                        members={teamMembers}
                        onChange={updateFilters}
                        onClear={() => updateFilters(EMPTY_FILTERS)}
                      />
                    )}
                  </div>
                    <SortControls
                      includeAssignee={false}
                      onDirectionToggle={() => setSortDirection((direction) => direction === 'asc' ? 'desc' : 'asc')}
                      onSortByChange={(nextSort) => {
                        setSortBy(nextSort)
                        setCurrentPage(1)
                      }}
                      sortBy={sortBy}
                      sortDirection={sortDirection}
                    />
                  </div>
              </div>
              <div className="applied-sort">
                <span>Showing tasks assigned to <strong>{currentUser.name}</strong></span>
                <span>{SORT_LABELS[sortBy]}: {getSortDirectionLabel(sortBy, sortDirection)}</span>
              </div>
              <TaskTable
                emptyTitle="No tasks match your view"
                members={teamMembers}
                mode="assignee"
                onStatusChange={updateTaskStatus}
                showAssignee={false}
                tasks={visibleTasks}
              />
              <Pagination
                onPageChange={setCurrentPage}
                page={currentPage}
                pageCount={pageCount}
                pageSize={PAGE_SIZE}
                total={tasksForPage.length}
              />
            </section>
          </section>
        )}

        {activePage === 'team' && (
          <section className="page-content">
            <div className="page-heading">
              <div>
                <span className="eyebrow">Shared workspace</span>
                <h1>Team</h1>
                <p>See team workloads and every task across the workspace.</p>
              </div>
              <button className="primary-button" onClick={() => setCreateTaskOpen(true)} type="button">
                <Plus size={17} /> New task
              </button>
            </div>
            <div className="team-metrics">
              <MetricCard
                detail={`${teamMembers.length} active members`}
                icon={<UsersRound size={17} />}
                label="Team members"
                value={teamMembers.length}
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
              {teamMembers.map((member) => {
                const memberTasks = tasks.filter(
                  (task) => task.assigneeId === member.id && task.status !== 'Completed',
                )
                const maxOpenTasks = Math.max(
                  1,
                  ...teamMembers.map((teamMember) =>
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
            <div><h2>Team tasks</h2><p>All workspace tasks · sorted by {SORT_LABELS[sortBy].toLowerCase()}</p></div>
            </div>
            <section className="surface task-list-surface">
              <div className="list-toolbar">
                <label className="list-search">
                  <Search size={16} aria-hidden="true" />
                  <input
                    aria-label="Search team tasks"
                    onChange={(event) => {
                      setSearch(event.target.value)
                      setCurrentPage(1)
                    }}
                    placeholder="Search team tasks"
                    value={search}
                  />
                </label>
                <div className="toolbar-actions">
                  <div className="filter-control">
                    <button
                      aria-expanded={filterOpen}
                      className={`secondary-button${activeFilters ? ' selected' : ''}`}
                      onClick={() => setFilterOpen((open) => !open)}
                      type="button"
                    >
                      <SlidersHorizontal size={15} /> Filter {activeFilters && <span className="filter-indicator" />} <ChevronDown size={14} />
                    </button>
                    {filterOpen && (
                      <FilterPanel
                        filters={filters}
                        includeAssignee
                        members={teamMembers}
                        onChange={updateFilters}
                        onClear={() => updateFilters(EMPTY_FILTERS)}
                      />
                    )}
                  </div>
                    <SortControls
                      includeAssignee
                      onDirectionToggle={() => setSortDirection((direction) => direction === 'asc' ? 'desc' : 'asc')}
                      onSortByChange={(nextSort) => {
                        setSortBy(nextSort)
                        setCurrentPage(1)
                      }}
                      sortBy={sortBy}
                      sortDirection={sortDirection}
                    />
                  </div>
              </div>
              <div className="applied-sort">
                <span>Showing tasks for <strong>all team members</strong></span>
                <span>{SORT_LABELS[sortBy]}: {getSortDirectionLabel(sortBy, sortDirection)}</span>
              </div>
              <TaskTable
                emptyTitle="No team tasks match your view"
                members={teamMembers}
                mode="manage"
                onDelete={setDeletingTask}
                onEdit={openEditTask}
                showAssignee
                tasks={visibleTasks}
              />
              <Pagination
                onPageChange={setCurrentPage}
                page={currentPage}
                pageCount={pageCount}
                pageSize={PAGE_SIZE}
                total={tasksForPage.length}
              />
            </section>
          </section>
        )}
      </main>
      {(createTaskOpen || editingTask !== null) && (
        <TaskModal
          key={editingTask?.id ?? 'new-task'}
          members={teamMembers}
          onClose={() => {
            setCreateTaskOpen(false)
            setEditingTask(null)
          }}
          onSave={editingTask ? updateTask : createTask}
          task={editingTask ?? undefined}
        />
      )}
      {deletingTask && (
        <DeleteTaskDialog
          onCancel={() => setDeletingTask(null)}
          onConfirm={deleteTask}
          task={deletingTask}
        />
      )}
    </div>
  )
}

export default App
