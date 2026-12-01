import { ApiError } from '../errors/ApiError.js'
import type {
  ApiPriority,
  ApiTaskStatus,
  DashboardProgressPeriod,
  TaskCreateInput,
  TaskListQuery,
  TaskWriteInput,
} from '../types/api.js'

const taskStatuses: ApiTaskStatus[] = ['To do', 'In progress', 'Completed']
const priorities: ApiPriority[] = ['Low', 'Medium', 'High']
const sortFields = ['dueDate', 'priority', 'status', 'taskName', 'assignee'] as const
const dueFilters = ['any', 'overdue', 'dueIn7Days', 'thisMonth'] as const
const writableFields = new Set(['title', 'description', 'status', 'priority', 'dueDate', 'assigneeId'])

function queryValue(query: Record<string, unknown>, key: string, fallback?: string) {
  const value = query[key]
  if (value === undefined) return fallback
  if (typeof value !== 'string') {
    throw new ApiError(400, 'INVALID_QUERY', `Query parameter "${key}" must be a single string.`)
  }
  return value
}

function positiveInteger(value: string | undefined, field: string, fallback: number, max?: number) {
  if (value === undefined) return fallback
  if (!/^\d+$/.test(value)) {
    throw new ApiError(400, 'INVALID_QUERY', `"${field}" must be a positive integer.`)
  }
  const parsed = Number(value)
  if (!Number.isSafeInteger(parsed) || parsed < 1 || (max !== undefined && parsed > max)) {
    throw new ApiError(
      400,
      'INVALID_QUERY',
      max === undefined
        ? `"${field}" must be a positive integer.`
        : `"${field}" must be between 1 and ${max}.`,
    )
  }
  return parsed
}

function enumValue<const T extends readonly string[]>(
  value: string | undefined,
  field: string,
  allowed: T,
) {
  if (value === undefined) return undefined
  if (!allowed.some((option) => option === value)) {
    throw new ApiError(400, 'INVALID_QUERY', `"${field}" must be one of: ${allowed.join(', ')}.`)
  }
  return value as T[number]
}

export function parseTaskListQuery(query: Record<string, unknown>): TaskListQuery {
  const search = queryValue(query, 'search')
  if (search !== undefined && search.length > 200) {
    throw new ApiError(400, 'INVALID_QUERY', '"search" must be 200 characters or fewer.')
  }

  const sortBy = enumValue(queryValue(query, 'sortBy', 'dueDate'), 'sortBy', sortFields)
  const sortOrder = enumValue(queryValue(query, 'sortOrder', 'asc'), 'sortOrder', ['asc', 'desc'] as const)
  const due = enumValue(queryValue(query, 'due', 'any'), 'due', dueFilters)
  const status = enumValue(queryValue(query, 'status'), 'status', taskStatuses)
  const priority = enumValue(queryValue(query, 'priority'), 'priority', priorities)
  const assigneeId = queryValue(query, 'assigneeId')

  if (assigneeId !== undefined && (assigneeId.trim().length === 0 || assigneeId.length > 100)) {
    throw new ApiError(400, 'INVALID_QUERY', '"assigneeId" must be a non-empty ID of at most 100 characters.')
  }

  return {
    page: positiveInteger(queryValue(query, 'page'), 'page', 1),
    pageSize: positiveInteger(queryValue(query, 'pageSize'), 'pageSize', 8, 100),
    ...(search?.trim() ? { search: search.trim() } : {}),
    ...(status ? { status } : {}),
    ...(priority ? { priority } : {}),
    ...(assigneeId ? { assigneeId } : {}),
    due: due ?? 'any',
    sortBy: sortBy ?? 'dueDate',
    sortOrder: sortOrder ?? 'asc',
  }
}

export function parseDashboardProgressPeriod(query: Record<string, unknown>): DashboardProgressPeriod {
  const period = queryValue(query, 'period', 'month')
  if (period !== 'week' && period !== 'month') {
    throw new ApiError(400, 'INVALID_QUERY', '"period" must be either week or month.')
  }
  return period
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requiredString(
  body: Record<string, unknown>,
  field: string,
  options: { required: boolean; minLength?: number; maxLength: number },
) {
  if (!(field in body)) {
    if (options.required) {
      throw new ApiError(400, 'VALIDATION_ERROR', `"${field}" is required.`)
    }
    return undefined
  }
  const value = body[field]
  if (typeof value !== 'string') {
    throw new ApiError(400, 'VALIDATION_ERROR', `"${field}" must be a string.`)
  }
  const normalized = value.trim()
  if (options.minLength !== undefined && normalized.length < options.minLength) {
    throw new ApiError(400, 'VALIDATION_ERROR', `"${field}" must not be empty.`)
  }
  if (normalized.length > options.maxLength) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      `"${field}" must be ${options.maxLength} characters or fewer.`,
    )
  }
  return normalized
}

function parseDate(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ApiError(400, 'VALIDATION_ERROR', '"dueDate" must use YYYY-MM-DD format.')
  }
  const date = new Date(`${value}T00:00:00.000Z`)
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new ApiError(400, 'VALIDATION_ERROR', '"dueDate" must be a real calendar date.')
  }
  return value
}

export function parseTaskWrite(body: unknown): TaskCreateInput
export function parseTaskWrite(body: unknown, partial: true): TaskWriteInput
export function parseTaskWrite(body: unknown, partial = false): TaskCreateInput | TaskWriteInput {
  if (!isRecord(body)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'The request body must be a JSON object.')
  }

  const unexpectedFields = Object.keys(body).filter((field) => !writableFields.has(field))
  if (unexpectedFields.length) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'The request contains unsupported fields.', {
      fields: unexpectedFields,
    })
  }
  if (partial && Object.keys(body).length === 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'At least one task field must be provided.')
  }

  const input: TaskWriteInput = {}
  const title = requiredString(body, 'title', {
    required: !partial,
    minLength: 1,
    maxLength: 120,
  })
  const description = requiredString(body, 'description', { required: false, maxLength: 2000 })
  const assigneeId = requiredString(body, 'assigneeId', {
    required: !partial,
    minLength: 1,
    maxLength: 100,
  })
  const dueDate = 'dueDate' in body ? parseDate(body.dueDate) : undefined
  if (!partial && dueDate === undefined) {
    throw new ApiError(400, 'VALIDATION_ERROR', '"dueDate" is required.')
  }

  if (title !== undefined) input.title = title
  if (description !== undefined) input.description = description
  if (assigneeId !== undefined) input.assigneeId = assigneeId
  if (dueDate !== undefined) input.dueDate = dueDate

  if ('status' in body) {
    if (typeof body.status !== 'string' || !taskStatuses.includes(body.status as ApiTaskStatus)) {
      throw new ApiError(400, 'VALIDATION_ERROR', '"status" must be To do, In progress, or Completed.')
    }
    input.status = body.status as ApiTaskStatus
  } else if (!partial) {
    input.status = 'To do'
  }

  if ('priority' in body) {
    if (typeof body.priority !== 'string' || !priorities.includes(body.priority as ApiPriority)) {
      throw new ApiError(400, 'VALIDATION_ERROR', '"priority" must be Low, Medium, or High.')
    }
    input.priority = body.priority as ApiPriority
  } else if (!partial) {
    input.priority = 'Medium'
  }

  if (partial) return input
  if (title === undefined || assigneeId === undefined || dueDate === undefined) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Task title, assignee, and due date are required.')
  }
  return {
    title,
    description: description ?? '',
    status: input.status ?? 'To do',
    priority: input.priority ?? 'Medium',
    dueDate,
    assigneeId,
  }
}

export function parseId(value: string | string[] | undefined, resource: string) {
  if (typeof value !== 'string' || value.trim().length === 0 || value.length > 100) {
    throw new ApiError(400, 'INVALID_ID', `A valid ${resource} ID is required.`)
  }
  return value
}
