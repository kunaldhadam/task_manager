import { useState, type FormEvent } from 'react'
import { CheckCircle2, Plus, Trash2, X } from 'lucide-react'
import { currentUser } from '../data/mockData'
import type { Priority, Task, TaskStatus, TeamMember } from '../types'

export function TaskModal({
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

export function DeleteTaskDialog({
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
