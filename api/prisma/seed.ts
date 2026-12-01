import { Priority, TaskStatus } from '@prisma/client'
import {
  defaultCurrentUserId,
  seedMembers,
  seedTasks,
} from './seedData.js'
import { prisma } from '../src/db/prisma.js'

const statusMap: Record<(typeof seedTasks)[number]['status'], TaskStatus> = {
  'To do': TaskStatus.TODO,
  'In progress': TaskStatus.IN_PROGRESS,
  Completed: TaskStatus.COMPLETED,
}

const priorityMap: Record<(typeof seedTasks)[number]['priority'], Priority> = {
  Low: Priority.LOW,
  Medium: Priority.MEDIUM,
  High: Priority.HIGH,
}

async function seed() {
  await prisma.$transaction(
    async (transaction) => {
      for (const member of seedMembers) {
        await transaction.user.upsert({
          where: { id: member.id },
          create: {
            ...member,
            email: `${member.id}@task-manager.example.test`,
          },
          update: member,
        })
      }

      for (const task of seedTasks) {
        await transaction.task.upsert({
          where: { id: task.id },
          create: {
            ...task,
            status: statusMap[task.status],
            priority: priorityMap[task.priority],
            dueDate: new Date(`${task.dueDate}T00:00:00.000Z`),
          },
          update: {
            title: task.title,
            description: task.description,
            status: statusMap[task.status],
            priority: priorityMap[task.priority],
            assigneeId: task.assigneeId,
            dueDate: new Date(`${task.dueDate}T00:00:00.000Z`),
          },
        })
      }
    },
    { timeout: 30_000 },
  )

  const defaultCurrentUser = seedMembers.find((member) => member.id === defaultCurrentUserId)
  console.log(`Seeded ${seedMembers.length} team members and ${seedTasks.length} tasks.`)
  if (defaultCurrentUser) {
    console.log(`Current demo user: ${defaultCurrentUser.name} (${defaultCurrentUser.id}).`)
  }
}

seed()
  .catch((error: unknown) => {
    console.error('Database seeding failed:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
