import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import {
  createTask as createTaskRequest,
  deleteTask as deleteTaskRequest,
  fetchDashboardSummary,
  fetchOverviewTasks,
  fetchTaskPage,
  fetchTeamMembers,
  updateTask as updateTaskRequest,
  type ApiTask,
  type DashboardSummary,
  type TaskPage,
} from './api/client'
import { currentUserId } from './config'
import type { Task, TaskStatus, TeamMember } from './types'
import {
  EMPTY_FILTERS,
  PAGE_SIZE,
  type Filters,
  type Page,
  type ProgressPeriod,
  type SortDirection,
  type SortKey,
} from './types/taskViews'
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

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'The API request failed.'
}

function App() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const activePage = PATH_PAGES[pathname] ?? 'overview'
  const [members, setMembers] = useState<TeamMember[]>([])
  const [membersLoaded, setMembersLoaded] = useState(false)
  const [membersError, setMembersError] = useState('')
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [summaryLoadedKey, setSummaryLoadedKey] = useState('')
  const [summaryErrorResult, setSummaryErrorResult] = useState<{ key: string; message: string } | null>(null)
  const [overviewTasks, setOverviewTasks] = useState<ApiTask[]>([])
  const [overviewLoadedKey, setOverviewLoadedKey] = useState('')
  const [overviewErrorResult, setOverviewErrorResult] = useState<{ key: string; message: string } | null>(null)
  const [taskPage, setTaskPage] = useState<TaskPage | null>(null)
  const [taskLoadedKey, setTaskLoadedKey] = useState('')
  const [taskErrorResult, setTaskErrorResult] = useState<{ key: string; message: string } | null>(null)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS)
  const [filterOpen, setFilterOpen] = useState(false)
  const [sortBy, setSortBy] = useState<SortKey>('dueDate')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [progressPeriod, setProgressPeriod] = useState<ProgressPeriod>('month')
  const [currentPage, setCurrentPage] = useState(1)
  const [refreshKey, setRefreshKey] = useState(0)
  const [createTaskOpen, setCreateTaskOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [deletingTask, setDeletingTask] = useState<Task | null>(null)
  const currentUser = members.find((member) => member.id === currentUserId)
  const currentUserIdForTasks = currentUser?.id
  const currentUserError = membersLoaded
    ? membersError || (!currentUser
      ? `The configured demo user "${currentUserId}" was not found in the team workspace.`
      : '')
    : ''
  const summaryRequestKey = `${refreshKey}:${progressPeriod}`
  const overviewRequestKey = String(refreshKey)
  const taskRequestKey = JSON.stringify([
    activePage,
    currentPage,
    search,
    filters,
    sortBy,
    sortDirection,
    currentUserId,
    refreshKey,
  ])
  const summaryLoading = summaryLoadedKey !== summaryRequestKey
  const summaryError = summaryErrorResult?.key === summaryRequestKey
    ? summaryErrorResult.message
    : ''
  const overviewLoading = overviewLoadedKey !== overviewRequestKey
  const overviewError = overviewErrorResult?.key === overviewRequestKey
    ? overviewErrorResult.message
    : ''
  const taskLoading = activePage !== 'overview'
    && !(activePage === 'my-tasks' && currentUserError)
    && taskLoadedKey !== taskRequestKey
  const taskError = taskErrorResult?.key === taskRequestKey
    ? taskErrorResult.message
    : activePage === 'my-tasks' ? currentUserError : ''

  useEffect(() => {
    const controller = new AbortController()
    fetchTeamMembers(controller.signal)
      .then(setMembers)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setMembersError(getErrorMessage(error))
      })
      .finally(() => {
        if (!controller.signal.aborted) setMembersLoaded(true)
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    fetchDashboardSummary(progressPeriod, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setSummary(result)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setSummaryErrorResult({ key: summaryRequestKey, message: getErrorMessage(error) })
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setSummaryLoadedKey(summaryRequestKey)
      })
    return () => controller.abort()
  }, [progressPeriod, refreshKey, summaryRequestKey])

  useEffect(() => {
    const controller = new AbortController()
    fetchOverviewTasks(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setOverviewTasks(result)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setOverviewTasks([])
          setOverviewErrorResult({ key: overviewRequestKey, message: getErrorMessage(error) })
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setOverviewLoadedKey(overviewRequestKey)
      })
    return () => controller.abort()
  }, [overviewRequestKey, refreshKey])

  useEffect(() => {
    if (activePage === 'overview' || (activePage === 'my-tasks' && !currentUserIdForTasks)) return

    const controller = new AbortController()
    fetchTaskPage({
      page: currentPage,
      pageSize: PAGE_SIZE,
      search,
      status: filters.status,
      priority: filters.priority,
      assigneeId: activePage === 'my-tasks'
        ? currentUserIdForTasks ?? ''
        : filters.assigneeId,
      due: filters.due,
      sortBy,
      sortDirection,
    }, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        setTaskPage(result)
        const lastPage = Math.max(1, result.pagination.totalPages)
        if (currentPage > lastPage) setCurrentPage(lastPage)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setTaskErrorResult({ key: taskRequestKey, message: getErrorMessage(error) })
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setTaskLoadedKey(taskRequestKey)
      })
    return () => controller.abort()
  }, [activePage, currentPage, currentUserIdForTasks, filters, refreshKey, search, sortBy, sortDirection, taskRequestKey])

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

  async function createTask(task: Omit<Task, 'id'>) {
    await createTaskRequest(task)
    setCreateTaskOpen(false)
    setRefreshKey((key) => key + 1)
    changePage('team')
  }

  async function updateTask(updatedFields: Omit<Task, 'id'>) {
    if (!editingTask) return
    await updateTaskRequest(editingTask.id, updatedFields)
    setEditingTask(null)
    setCurrentPage(1)
    setRefreshKey((key) => key + 1)
  }

  async function deleteTask() {
    if (!deletingTask) return
    await deleteTaskRequest(deletingTask.id)
    setDeletingTask(null)
    setCurrentPage(1)
    setRefreshKey((key) => key + 1)
  }

  async function updateTaskStatus(taskId: string, status: TaskStatus) {
    try {
      await updateTaskRequest(taskId, { status })
      setRefreshKey((key) => key + 1)
    } catch (error) {
      setTaskErrorResult({ key: taskRequestKey, message: getErrorMessage(error) })
    }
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

  const listTasks = taskPage?.data ?? []
  const listPagination = taskPage?.pagination
  const taskListBaseProps = {
    members,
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
    pageCount: listPagination?.totalPages ?? 0,
    total: listPagination?.total ?? 0,
    onPageChange: setCurrentPage,
    loading: taskLoading,
    error: taskError,
  }

  const myTasksListProps: Extract<TaskListSectionProps, { mode: 'assignee' }> = {
    ...taskListBaseProps,
    mode: 'assignee',
    tasks: listTasks,
    showAssignee: false,
    emptyTitle: 'No tasks match your view',
    searchLabel: 'Search my tasks',
    searchPlaceholder: 'Search my tasks',
    appliedSortDescription: currentUser ? `Showing tasks assigned to ${currentUser.name}` : '',
    includeAssignee: false,
    onStatusChange: updateTaskStatus,
  }

  const teamTaskListProps: Extract<TaskListSectionProps, { mode: 'manage' }> = {
    ...taskListBaseProps,
    mode: 'manage',
    tasks: listTasks,
    showAssignee: true,
    emptyTitle: 'No team tasks match your view',
    searchLabel: 'Search team tasks',
    searchPlaceholder: 'Search team tasks',
    appliedSortDescription: 'Showing tasks for all team members',
    includeAssignee: true,
    onEdit: openEditTask,
    onDelete: setDeletingTask,
  }

  const myWorkload = currentUser
    ? summary?.teamWorkload.find((member) => member.id === currentUser.id)
    : undefined
  const progressPeriodLabel = progressPeriod === 'week' ? 'this week' : 'this month'
  const myTasksSummaryError = currentUserError || (summary && currentUser && !myWorkload
    ? 'Your account was not found in the team workspace.'
    : summaryError)

  if (!PATH_PAGES[pathname]) return <Navigate to="/" replace />

  return (
    <div className="app-shell">
      <Sidebar activePage={activePage} currentUser={currentUser} onNavigate={changePage} />
      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span><span className="breadcrumb-separator">/</span>
            <strong>{pageLabels[activePage]}</strong>
          </div>
          <div className="topbar-actions">
            {currentUser && (
              <div className="user-chip">
                <Avatar member={currentUser} size="small" />
                <span>{currentUser.name}</span>
                <ChevronDown size={14} aria-hidden="true" />
              </div>
            )}
          </div>
        </header>

        {membersError && <p className="api-error global-api-error" role="alert">Could not load team members: {membersError}</p>}
        {activePage === 'overview' && (
          <OverviewPage
            onCreateTask={() => setCreateTaskOpen(true)}
            onDeleteTask={setDeletingTask}
            onEditTask={openEditTask}
            onProgressPeriodChange={setProgressPeriod}
            onViewTeam={() => changePage('team')}
            previewError={overviewError}
            previewLoading={overviewLoading}
            previewTasks={overviewTasks}
            progressPeriod={progressPeriod}
            progressPeriodLabel={progressPeriodLabel}
            summary={summary}
            summaryError={summaryError}
            summaryLoading={summaryLoading}
            userName={currentUser?.name ?? ''}
          />
        )}
        {activePage === 'my-tasks' && (
          <MyTasksPage
            assignedCount={myWorkload?.assignedTasks ?? null}
            inProgressCount={myWorkload?.inProgressTasks ?? null}
            overdueCount={myWorkload?.overdueTasks ?? null}
            summaryError={myTasksSummaryError}
            summaryLoading={summaryLoading}
            taskListProps={myTasksListProps}
          />
        )}
        {activePage === 'team' && (
          <TeamPage
            members={members}
            onCreateTask={() => setCreateTaskOpen(true)}
            summary={summary}
            summaryError={summaryError}
            summaryLoading={summaryLoading}
            taskListProps={teamTaskListProps}
          />
        )}
      </main>
      {(createTaskOpen || editingTask !== null) && (
        <TaskModal
          key={editingTask?.id ?? 'new-task'}
          members={members}
          defaultAssigneeId={currentUser?.id ?? members[0]?.id ?? ''}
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
