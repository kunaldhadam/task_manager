import { Router } from 'express'
import { Prisma, Priority, TaskStatus } from '@prisma/client'
import { prisma } from '../db/prisma.js'
import { ApiError } from '../errors/ApiError.js'
import type {
  DashboardProgressPeriod,
  TaskCreateInput,
  TaskListQuery,
  TaskWriteInput,
} from '../types/api.js'
import {
  serializeTask,
  serializeUser,
  toDatabasePriority,
  toDatabaseStatus,
} from '../utils/serialization.js'
import {
  parseDashboardProgressPeriod,
  parseId,
  parseTaskListQuery,
  parseTaskWrite,
} from '../validation/taskValidation.js'

const router = Router()
const taskWithAssignee = { assignee: true } satisfies Prisma.TaskInclude

function startOfToday() {
  const now = new Date()
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
}

function getProgressDateRange(period: DashboardProgressPeriod) {
  const now = new Date()
  let start: Date
  let end: Date
  if (period === 'week') {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
    end = new Date(start)
    end.setDate(end.getDate() + 7)
  } else {
    start = new Date(now.getFullYear(), now.getMonth(), 1)
    end = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  }
  return {
    start: new Date(Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())),
    end: new Date(Date.UTC(end.getFullYear(), end.getMonth(), end.getDate())),
  }
}

function getTaskWhere(query: TaskListQuery): Prisma.TaskWhereInput {
  const where: Prisma.TaskWhereInput = {}
  if (query.status) where.status = toDatabaseStatus(query.status)
  if (query.priority) where.priority = toDatabasePriority(query.priority)
  if (query.assigneeId) where.assigneeId = query.assigneeId
  if (query.search) {
    where.OR = [
      { title: { contains: query.search, mode: 'insensitive' } },
      { description: { contains: query.search, mode: 'insensitive' } },
      { assignee: { is: { name: { contains: query.search, mode: 'insensitive' } } } },
    ]
  }

  const today = startOfToday()
  if (query.due === 'overdue') {
    where.dueDate = { lt: today }
    where.AND = [{ status: { not: TaskStatus.COMPLETED } }]
  } else if (query.due === 'dueIn7Days') {
    const weekAhead = new Date(today)
    weekAhead.setUTCDate(weekAhead.getUTCDate() + 7)
    where.dueDate = { gte: today, lte: weekAhead }
    where.AND = [{ status: { not: TaskStatus.COMPLETED } }]
  } else if (query.due === 'thisMonth') {
    const monthStart = new Date(Date.UTC(today.getFullYear(), today.getMonth(), 1))
    const nextMonth = new Date(Date.UTC(today.getFullYear(), today.getMonth() + 1, 1))
    where.dueDate = { gte: monthStart, lt: nextMonth }
  }

  return where
}

function getTaskOrderBy(query: TaskListQuery): Prisma.TaskOrderByWithRelationInput[] {
  const direction = query.sortOrder
  const orderBy: Prisma.TaskOrderByWithRelationInput =
    query.sortBy === 'dueDate'
      ? { dueDate: direction }
      : query.sortBy === 'priority'
        ? { priority: direction }
        : query.sortBy === 'status'
          ? { status: direction }
          : query.sortBy === 'taskName'
            ? { title: direction }
            : { assignee: { name: direction } }
  return [orderBy, { id: 'asc' }]
}

function taskWriteData(input: TaskWriteInput): Prisma.TaskUncheckedUpdateInput {
  return {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.status !== undefined ? { status: toDatabaseStatus(input.status) } : {}),
    ...(input.priority !== undefined ? { priority: toDatabasePriority(input.priority) } : {}),
    ...(input.dueDate !== undefined
      ? { dueDate: new Date(`${input.dueDate}T00:00:00.000Z`) }
      : {}),
    ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId } : {}),
  }
}

function taskCreateData(input: TaskCreateInput): Prisma.TaskUncheckedCreateInput {
  return {
    title: input.title,
    description: input.description,
    status: toDatabaseStatus(input.status),
    priority: toDatabasePriority(input.priority),
    dueDate: new Date(`${input.dueDate}T00:00:00.000Z`),
    assigneeId: input.assigneeId,
  }
}

async function assertAssigneeExists(assigneeId: string | undefined) {
  if (!assigneeId) return
  const member = await prisma.user.findUnique({ where: { id: assigneeId }, select: { id: true } })
  if (!member) {
    throw new ApiError(400, 'INVALID_ASSIGNEE', 'The selected assignee does not exist.')
  }
}

router.get('/health', async (_request, response) => {
  try {
    await prisma.$queryRaw`SELECT 1`
  } catch (error) {
    console.error('Database health check failed:', error)
    throw new ApiError(503, 'DATABASE_UNAVAILABLE', 'The database is unavailable.')
  }
  response.json({ data: { status: 'ok', database: 'connected' } })
})

router.get('/users', async (_request, response) => {
  const users = await prisma.user.findMany({ orderBy: { name: 'asc' } })
  response.json({ data: users.map(serializeUser) })
})

router.get('/tasks', async (request, response) => {
  const query = parseTaskListQuery(request.query)
  const where = getTaskWhere(query)
  const [tasks, total] = await prisma.$transaction([
    prisma.task.findMany({
      where,
      include: taskWithAssignee,
      orderBy: getTaskOrderBy(query),
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    prisma.task.count({ where }),
  ])

  response.json({
    data: tasks.map(serializeTask),
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.ceil(total / query.pageSize),
    },
  })
})

router.get('/tasks/:id', async (request, response) => {
  const id = parseId(request.params.id, 'task')
  const task = await prisma.task.findUnique({
    where: { id },
    include: taskWithAssignee,
  })
  if (!task) throw new ApiError(404, 'TASK_NOT_FOUND', 'Task not found.')
  response.json({ data: serializeTask(task) })
})

router.post('/tasks', async (request, response) => {
  const input = parseTaskWrite(request.body)
  await assertAssigneeExists(input.assigneeId)
  const task = await prisma.task.create({
    data: taskCreateData(input),
    include: taskWithAssignee,
  })
  response.status(201).json({ data: serializeTask(task) })
})

router.patch('/tasks/:id', async (request, response) => {
  const id = parseId(request.params.id, 'task')
  const input = parseTaskWrite(request.body, true)
  await assertAssigneeExists(input.assigneeId)
  const task = await prisma.task.update({
    where: { id },
    data: taskWriteData(input),
    include: taskWithAssignee,
  })
  response.json({ data: serializeTask(task) })
})

router.delete('/tasks/:id', async (request, response) => {
  const id = parseId(request.params.id, 'task')
  await prisma.task.delete({ where: { id } })
  response.status(204).end()
})

router.get('/dashboard/summary', async (request, response) => {
  const today = startOfToday()
  const period = parseDashboardProgressPeriod(request.query)
  const progressRange = getProgressDateRange(period)
  const [
    totalTasks,
    statusCounts,
    overdueCount,
    overdueTasks,
    users,
    workloadCounts,
    overdueWorkloadCounts,
    progressCounts,
  ] =
    await Promise.all([
      prisma.task.count(),
      prisma.task.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.task.count({
        where: { dueDate: { lt: today }, status: { not: TaskStatus.COMPLETED } },
      }),
      prisma.task.findMany({
        where: { dueDate: { lt: today }, status: { not: TaskStatus.COMPLETED } },
        include: taskWithAssignee,
        orderBy: [{ dueDate: 'asc' }, { id: 'asc' }],
        take: 5,
      }),
      prisma.user.findMany({ orderBy: { name: 'asc' } }),
      prisma.task.groupBy({
        by: ['assigneeId', 'status'],
        _count: { _all: true },
      }),
      prisma.task.groupBy({
        by: ['assigneeId'],
        where: { dueDate: { lt: today }, status: { not: TaskStatus.COMPLETED } },
        _count: { _all: true },
      }),
      prisma.task.groupBy({
        by: ['status'],
        where: { dueDate: { gte: progressRange.start, lt: progressRange.end } },
        _count: { _all: true },
      }),
    ])

  const counts = {
    toDo: 0,
    inProgress: 0,
    completed: 0,
  }
  for (const entry of statusCounts) {
    if (entry.status === TaskStatus.TODO) counts.toDo = entry._count._all
    if (entry.status === TaskStatus.IN_PROGRESS) counts.inProgress = entry._count._all
    if (entry.status === TaskStatus.COMPLETED) counts.completed = entry._count._all
  }

  const progress = { toDo: 0, inProgress: 0, completed: 0 }
  for (const entry of progressCounts) {
    if (entry.status === TaskStatus.TODO) progress.toDo = entry._count._all
    if (entry.status === TaskStatus.IN_PROGRESS) progress.inProgress = entry._count._all
    if (entry.status === TaskStatus.COMPLETED) progress.completed = entry._count._all
  }
  const progressTaskCount = progress.toDo + progress.inProgress + progress.completed

  const workloadByUser = new Map<string, {
    assignedTasks: number
    openTasks: number
    toDoTasks: number
    inProgressTasks: number
    completedTasks: number
  }>()
  for (const entry of workloadCounts) {
    const count = entry._count._all
    const current = workloadByUser.get(entry.assigneeId) ?? {
      assignedTasks: 0,
      openTasks: 0,
      toDoTasks: 0,
      inProgressTasks: 0,
      completedTasks: 0,
    }
    current.assignedTasks += count
    if (entry.status === TaskStatus.COMPLETED) current.completedTasks = count
    else current.openTasks += count
    if (entry.status === TaskStatus.TODO) current.toDoTasks = count
    if (entry.status === TaskStatus.IN_PROGRESS) current.inProgressTasks = count
    workloadByUser.set(entry.assigneeId, current)
  }
  const overdueByUser = new Map(
    overdueWorkloadCounts.map((entry) => [entry.assigneeId, entry._count._all]),
  )

  response.json({
    data: {
      totalTasks,
      taskCounts: counts,
      overdueCount,
      overdueTasks: overdueTasks.map(serializeTask),
      taskProgress: {
        period,
        dueTaskCount: progressTaskCount,
        ...progress,
        completionPercent: progressTaskCount
          ? Math.round((progress.completed / progressTaskCount) * 100)
          : 0,
      },
      teamWorkload: users.map((user) => ({
        ...serializeUser(user),
        ...(workloadByUser.get(user.id) ?? {
          assignedTasks: 0,
          openTasks: 0,
          toDoTasks: 0,
          inProgressTasks: 0,
          completedTasks: 0,
        }),
        overdueTasks: overdueByUser.get(user.id) ?? 0,
      })),
    },
  })
})

export default router
