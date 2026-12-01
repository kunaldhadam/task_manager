import assert from 'node:assert/strict'
import test from 'node:test'
import { ApiError } from '../errors/ApiError.js'
import {
  parseDashboardProgressPeriod,
  parseTaskListQuery,
  parseTaskWrite,
} from './taskValidation.js'

test('task list parameters have stable server-side defaults', () => {
  assert.deepEqual(parseTaskListQuery({}), {
    page: 1,
    pageSize: 8,
    due: 'any',
    sortBy: 'dueDate',
    sortOrder: 'asc',
  })
})

test('task list parameters validate pagination and sorting', () => {
  assert.throws(
    () => parseTaskListQuery({ page: '0' }),
    (error: unknown) => error instanceof ApiError && error.statusCode === 400,
  )
  assert.throws(
    () => parseTaskListQuery({ pageSize: '101' }),
    (error: unknown) => error instanceof ApiError && error.message.includes('between 1 and 100'),
  )
  assert.throws(
    () => parseTaskListQuery({ sortBy: 'createdAt' }),
    (error: unknown) => error instanceof ApiError && error.message.includes('sortBy'),
  )
})

test('dashboard progress period defaults to month and rejects unknown values', () => {
  assert.equal(parseDashboardProgressPeriod({}), 'month')
  assert.equal(parseDashboardProgressPeriod({ period: 'week' }), 'week')
  assert.throws(
    () => parseDashboardProgressPeriod({ period: 'year' }),
    (error: unknown) => error instanceof ApiError && error.statusCode === 400,
  )
})

test('task creation validates required values and defaults optional fields', () => {
  assert.deepEqual(parseTaskWrite({
    title: '  Ship API  ',
    assigneeId: 'kunal',
    dueDate: '2026-12-10',
  }), {
    title: 'Ship API',
    description: '',
    status: 'To do',
    priority: 'Medium',
    dueDate: '2026-12-10',
    assigneeId: 'kunal',
  })
})

test('task writes reject invalid calendar dates, empty titles, and unknown fields', () => {
  const task = { title: 'Write tests', assigneeId: 'kunal', dueDate: '2026-02-31' }
  assert.throws(() => parseTaskWrite(task), /real calendar date/)
  assert.throws(
    () => parseTaskWrite({ ...task, dueDate: '2026-02-28', title: '   ' }),
    /must not be empty/,
  )
  assert.throws(
    () => parseTaskWrite({ ...task, dueDate: '2026-02-28', completed: true }),
    /unsupported fields/,
  )
})

test('partial task updates require at least one valid field', () => {
  assert.deepEqual(parseTaskWrite({ status: 'Completed' }, true), { status: 'Completed' })
  assert.throws(() => parseTaskWrite({}, true), /At least one task field/)
})
