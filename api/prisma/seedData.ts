export interface SeedMember {
  id: string
  name: string
  role: string
  color: string
}

export interface SeedTask {
  id: string
  title: string
  description: string
  priority: 'Low' | 'Medium' | 'High'
  status: 'To do' | 'In progress' | 'Completed'
  assigneeId: string
  dueDate: string
}

export const seedMembers = [
  { id: 'kunal', name: 'Kunal Mehta', role: 'Workspace owner', color: '#d8d890' },
  { id: 'aisha', name: 'Aisha Khan', role: 'Product designer', color: '#c0c060' },
  { id: 'marcus', name: 'Marcus Lee', role: 'Frontend engineer', color: '#90a830' },
  { id: 'jaya', name: 'Jaya Rao', role: 'Product manager', color: '#789030' },
] satisfies SeedMember[]

export const defaultCurrentUserId = 'kunal'

export const seedTasks = [
  {
    id: 'task-01',
    title: 'Draft onboarding content map',
    description: 'Outline the key steps for the new user journey.',
    priority: 'High',
    status: 'In progress',
    assigneeId: 'kunal',
    dueDate: '2026-11-28',
  },
  {
    id: 'task-02',
    title: 'Review onboarding flow',
    description: 'Check the latest prototype and share design feedback.',
    priority: 'High',
    status: 'In progress',
    assigneeId: 'aisha',
    dueDate: '2026-11-29',
  },
  {
    id: 'task-03',
    title: 'Validate task creation form',
    description: 'Review required fields and form error states.',
    priority: 'Medium',
    status: 'To do',
    assigneeId: 'kunal',
    dueDate: '2026-11-30',
  },
  {
    id: 'task-04',
    title: 'Prepare Q4 product review',
    description: 'Gather milestones and product metrics for the review.',
    priority: 'Medium',
    status: 'To do',
    assigneeId: 'marcus',
    dueDate: '2026-12-03',
  },
  {
    id: 'task-05',
    title: 'Finalize campaign landing page',
    description: 'Apply the final copy and review responsive layouts.',
    priority: 'High',
    status: 'In progress',
    assigneeId: 'jaya',
    dueDate: '2026-12-05',
  },
  {
    id: 'task-06',
    title: 'Create task filter interactions',
    description: 'Add status, priority, and date filtering.',
    priority: 'High',
    status: 'In progress',
    assigneeId: 'kunal',
    dueDate: '2026-12-06',
  },
  {
    id: 'task-07',
    title: 'Audit accessibility',
    description: 'Review keyboard focus, contrast, and labels.',
    priority: 'Medium',
    status: 'To do',
    assigneeId: 'aisha',
    dueDate: '2026-12-08',
  },
  {
    id: 'task-08',
    title: 'Document task workflows',
    description: 'Capture the current team process for the handoff.',
    priority: 'Low',
    status: 'Completed',
    assigneeId: 'kunal',
    dueDate: '2026-12-09',
  },
  {
    id: 'task-09',
    title: 'Review navigation labels',
    description: 'Confirm section names with the product team.',
    priority: 'Low',
    status: 'Completed',
    assigneeId: 'marcus',
    dueDate: '2026-12-10',
  },
  {
    id: 'task-10',
    title: 'Polish team workload cards',
    description: 'Align the workload display with the dashboard.',
    priority: 'Medium',
    status: 'To do',
    assigneeId: 'kunal',
    dueDate: '2026-12-11',
  },
  {
    id: 'task-11',
    title: 'Add empty-state illustrations',
    description: 'Create a helpful empty state for filtered task lists.',
    priority: 'Low',
    status: 'To do',
    assigneeId: 'kunal',
    dueDate: '2026-12-12',
  },
  {
    id: 'task-12',
    title: 'Check responsive behavior',
    description: 'Verify the dashboard and tables on smaller screens.',
    priority: 'Medium',
    status: 'In progress',
    assigneeId: 'jaya',
    dueDate: '2026-12-14',
  },
  {
    id: 'task-13',
    title: 'Write handoff notes',
    description: 'Summarize decisions and remaining implementation details.',
    priority: 'Low',
    status: 'To do',
    assigneeId: 'kunal',
    dueDate: '2026-12-16',
  },
  {
    id: 'task-14',
    title: 'Check API data contract',
    description: 'Compare task fields with the API response shape.',
    priority: 'High',
    status: 'To do',
    assigneeId: 'kunal',
    dueDate: '2026-12-18',
  },
  {
    id: 'task-15',
    title: 'Refine dashboard summary',
    description: 'Review the overview metrics and spacing.',
    priority: 'Medium',
    status: 'In progress',
    assigneeId: 'kunal',
    dueDate: '2026-12-20',
  },
  {
    id: 'task-16',
    title: 'Review final QA checklist',
    description: 'Prepare the release-ready UI checklist.',
    priority: 'High',
    status: 'To do',
    assigneeId: 'kunal',
    dueDate: '2027-01-04',
  },
] satisfies SeedTask[]
