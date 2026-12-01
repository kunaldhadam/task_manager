import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import type { Task, TaskStatus, TeamMember } from '../types'
import {
  PAGE_SIZE,
  SORT_LABELS,
  type Filters,
  type SortDirection,
  type SortKey,
} from '../types/taskViews'
import { getSortDirectionLabel } from '../utils/taskUtils'
import { TaskTable } from './TaskTable'

function FilterPanel({
  filters,
  onChange,
  members,
  includeAssignee,
  onClear,
  onClose,
}: {
  filters: Filters
  onChange: (filters: Filters) => void
  members: TeamMember[]
  includeAssignee: boolean
  onClear: () => void
  onClose: () => void
}) {
  return (
    <div className="filter-panel">
      <div className="filter-panel-heading">
        <strong>Filter tasks</strong>
        <div className="filter-panel-actions">
          <button className="text-button" onClick={onClear} type="button">Clear all</button>
          <button
            className="secondary-button filter-done-button"
            onClick={onClose}
            type="button"
          >
            Done
          </button>
        </div>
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
            onChange({ ...filters, due: event.target.value as Filters['due'] })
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

type SharedTaskListProps = {
  tasks: Task[]
  members: TeamMember[]
  showAssignee: boolean
  emptyTitle: string
  search: string
  searchLabel: string
  searchPlaceholder: string
  onSearchChange: (search: string) => void
  filters: Filters
  onFiltersChange: (filters: Filters) => void
  onClearFilters: () => void
  filtersActive: boolean
  filterOpen: boolean
  onFilterToggle: () => void
  includeAssignee: boolean
  sortBy: SortKey
  sortDirection: SortDirection
  onSortByChange: (sortBy: SortKey) => void
  onSortDirectionToggle: () => void
  appliedSortDescription: string
  page: number
  pageCount: number
  total: number
  onPageChange: (page: number) => void
  loading: boolean
  error?: string
}

export type TaskListSectionProps = SharedTaskListProps & (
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

export function TaskListSection(props: TaskListSectionProps) {
  return (
    <section className="surface task-list-surface">
      <div className="list-toolbar">
        <label className="list-search">
          <Search size={16} aria-hidden="true" />
          <input
            aria-label={props.searchLabel}
            onChange={(event) => props.onSearchChange(event.target.value)}
            placeholder={props.searchPlaceholder}
            value={props.search}
          />
        </label>
        <div className="toolbar-actions">
          <div className="filter-control">
            <button
              aria-expanded={props.filterOpen}
              className={`secondary-button${props.filtersActive ? ' selected' : ''}`}
              onClick={props.onFilterToggle}
              type="button"
            >
              <SlidersHorizontal size={15} /> Filter
              {props.filtersActive && <span className="filter-indicator" />}
              <ChevronDown size={14} />
            </button>
            {props.filterOpen && (
              <FilterPanel
                filters={props.filters}
                includeAssignee={props.includeAssignee}
                members={props.members}
                onChange={props.onFiltersChange}
                onClear={props.onClearFilters}
                onClose={props.onFilterToggle}
              />
            )}
          </div>
          <SortControls
            includeAssignee={props.includeAssignee}
            onDirectionToggle={props.onSortDirectionToggle}
            onSortByChange={props.onSortByChange}
            sortBy={props.sortBy}
            sortDirection={props.sortDirection}
          />
        </div>
      </div>
      <div className="applied-sort">
        <span>{props.appliedSortDescription}</span>
        <span>{SORT_LABELS[props.sortBy]}: {getSortDirectionLabel(props.sortBy, props.sortDirection)}</span>
      </div>
      {props.error && <p className="api-error" role="alert">{props.error}</p>}
      {props.loading && props.tasks.length === 0 ? (
        <p aria-live="polite" className="loading-message">Loading tasks…</p>
      ) : props.error && props.tasks.length === 0 ? null : props.mode === 'manage' ? (
        <TaskTable
          emptyTitle={props.emptyTitle}
          members={props.members}
          mode="manage"
          onDelete={props.onDelete}
          onEdit={props.onEdit}
          showAssignee={props.showAssignee}
          tasks={props.tasks}
        />
      ) : (
        <TaskTable
          emptyTitle={props.emptyTitle}
          members={props.members}
          mode="assignee"
          onStatusChange={props.onStatusChange}
          showAssignee={props.showAssignee}
          tasks={props.tasks}
        />
      )}
      {!props.error && (
        <Pagination
          onPageChange={props.onPageChange}
          page={props.page}
          pageCount={props.pageCount}
          pageSize={PAGE_SIZE}
          total={props.total}
        />
      )}
    </section>
  )
}
