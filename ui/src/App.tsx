import { useMemo, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { currentUser, initialTasks, teamMembers } from './data/mockData'
import type { Task, TaskStatus } from './types'
import {
  EMPTY_FILTERS,
  PAGE_SIZE,
  PRIORITY_ORDER,
  STATUS_ORDER,
  type Filters,
  type Page,
  type ProgressPeriod,
  type SortDirection,
  type SortKey,
} from './types/taskViews'
import {
  getMember,
  getProgressPeriodRange,
  isOverdue,
  parseDate,
  startOfToday,
} from './utils/taskUtils'
import { Avatar } from './components/Avatar'
import { DeleteTaskDialog, TaskModal } from './components/TaskDialogs'
import { Sidebar } from './components/Sidebar'
import type { TaskListSectionProps } from './components/TaskListSection'
import { MyTasksPage } from './pages/MyTasksPage'
import { OverviewPage } from './pages/OverviewPage'
import { TeamPage } from './pages/TeamPage'
import './App.css'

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

  const taskListBaseProps = {
    members: teamMembers,
    search,
    onSearchChange: (value: string) => {
      setSearch(value)
      setCurrentPage(1)
    },
    filters,
    onFiltersChange: updateFilters,
    onClearFilters: () => updateFilters(EMPTY_FILTERS),
    filtersActive: activeFilters,
    filterOpen,
    onFilterToggle: () => setFilterOpen((open) => !open),
    sortBy,
    sortDirection,
    onSortByChange: (nextSort: SortKey) => {
      setSortBy(nextSort)
      setCurrentPage(1)
    },
    onSortDirectionToggle: () =>
      setSortDirection((direction) => direction === 'asc' ? 'desc' : 'asc'),
    page: currentPage,
    pageCount,
    total: tasksForPage.length,
    onPageChange: setCurrentPage,
  }

  const myTasksListProps: Extract<TaskListSectionProps, { mode: 'assignee' }> = {
    ...taskListBaseProps,
    mode: 'assignee',
    tasks: visibleTasks,
    showAssignee: false,
    emptyTitle: 'No tasks match your view',
    searchLabel: 'Search my tasks',
    searchPlaceholder: 'Search my tasks',
    appliedSortDescription: `Showing tasks assigned to ${currentUser.name}`,
    includeAssignee: false,
    onStatusChange: updateTaskStatus,
  }

  const teamTaskListProps: Extract<TaskListSectionProps, { mode: 'manage' }> = {
    ...taskListBaseProps,
    mode: 'manage',
    tasks: visibleTasks,
    showAssignee: true,
    emptyTitle: 'No team tasks match your view',
    searchLabel: 'Search team tasks',
    searchPlaceholder: 'Search team tasks',
    appliedSortDescription: 'Showing tasks for all team members',
    includeAssignee: true,
    onEdit: openEditTask,
    onDelete: setDeletingTask,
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
          <OverviewPage
            completedCount={completedCount}
            completionPercent={completionPercent}
            inProgressCount={inProgressCount}
            members={teamMembers}
            onCreateTask={() => setCreateTaskOpen(true)}
            onDeleteTask={setDeletingTask}
            onEditTask={openEditTask}
            onProgressPeriodChange={setProgressPeriod}
            onViewTeam={() => changePage('team')}
            overdueCount={overdueCount}
            previewTasks={overviewPreviewTasks}
            progressCompletedCount={progressCompletedCount}
            progressCompletionPercent={progressCompletionPercent}
            progressInProgressCount={progressInProgressCount}
            progressPeriod={progressPeriod}
            progressPeriodLabel={progressPeriodLabel}
            progressTaskCount={progressTasks.length}
            progressToDoCount={progressToDoCount}
            tasks={tasks}
            userName={currentUser.name}
          />
        )}
        {activePage === 'my-tasks' && (
          <MyTasksPage
            assignedCount={tasks.filter((task) => task.assigneeId === currentUser.id).length}
            inProgressCount={tasks.filter(
              (task) => task.assigneeId === currentUser.id && task.status === 'In progress',
            ).length}
            overdueCount={tasks.filter(
              (task) => task.assigneeId === currentUser.id && isOverdue(task),
            ).length}
            taskListProps={myTasksListProps}
          />
        )}
        {activePage === 'team' && (
          <TeamPage
            completedCount={completedCount}
            members={teamMembers}
            onCreateTask={() => setCreateTaskOpen(true)}
            overdueCount={overdueCount}
            taskListProps={teamTaskListProps}
            tasks={tasks}
          />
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
