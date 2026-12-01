import { useState, type FormEvent } from 'react'
import { CheckCircle2, Plus, Trash2, X } from 'lucide-react'
import type { Priority, Task, TaskStatus, TeamMember } from '../types'

export function TaskModal({
  task,
  members,
  defaultAssigneeId,
  onClose,
  onSave,
}: {
  task?: Task
  members: TeamMember[]
  defaultAssigneeId: string
  onClose: () => void
  onSave: (task: Omit<Task, 'id'>) => Promise<void> | void
}) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [assigneeId, setAssigneeId] = useState(task?.assigneeId ?? defaultAssigneeId)
  const [priority, setPriority] = useState<Priority>(task?.priority ?? 'Medium')
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'To do')
  const [dueDate, setDueDate] = useState(task?.dueDate ?? '')
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)
  const isEditing = task !== undefined

  async function submitTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setSaveError('')
    try {
      await onSave({
        title: title.trim(),
        description: description.trim(),
        assigneeId,
        priority,
        status,
        dueDate,
      })
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'The task could not be saved.')
    } finally {
      setSaving(false)
    }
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
          {members.length === 0 && (
            <p className="api-error" role="alert">Team members could not be loaded. Refresh before saving.</p>
          )}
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
            <button className="primary-button" disabled={saving || members.length === 0} type="submit">
              {isEditing ? <CheckCircle2 size={16} /> : <Plus size={16} />}
              {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Create task'}
            </button>
          </div>
          {saveError && <p className="api-error" role="alert">{saveError}</p>}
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
  onConfirm: () => Promise<void> | void
}) {
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState(false)

  async function confirmDelete() {
    setDeleting(true)
    setDeleteError('')
    try {
      await onConfirm()
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'The task could not be deleted.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onCancel()
    }}>
      <section aria-labelledby="delete-task-title" aria-modal="true" className="confirm-dialog" role="dialog">
        <span className="confirm-icon"><Trash2 size={20} /></span>
        <h2 id="delete-task-title">Delete this task?</h2>
        <p><strong>{task.title}</strong> will be permanently removed from the workspace.</p>
        {deleteError && <p className="api-error" role="alert">{deleteError}</p>}
        <div className="modal-actions">
          <button className="secondary-button" onClick={onCancel} type="button">Cancel</button>
          <button className="danger-button" disabled={deleting} onClick={confirmDelete} type="button">
            <Trash2 size={15} /> {deleting ? 'Deleting…' : 'Delete task'}
          </button>
        </div>
      </section>
    </div>
  )
}
