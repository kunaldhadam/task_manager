import {
  Check,
  CheckCircle2,
  ChevronDown,
  LayoutDashboard,
  UsersRound,
} from 'lucide-react'
import type { TeamMember } from '../types'
import type { Page } from '../types/taskViews'
import { Avatar } from './Avatar'

export function Sidebar({ activePage, onNavigate, currentUser }: {
  activePage: Page
  onNavigate: (page: Page) => void
  currentUser?: TeamMember
}) {
  const navigation: { id: Page; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'my-tasks', label: 'My Tasks', icon: CheckCircle2 },
    { id: 'team', label: 'Team', icon: UsersRound },
  ]

  return (
    <aside className="sidebar">
      <button
        aria-label="Task Manager"
        className="brand"
        onClick={() => onNavigate('overview')}
        type="button"
      >
        <span className="brand-mark"><Check size={17} strokeWidth={3} /></span>
        <span>Task Manager</span>
      </button>
      <div className="nav-caption">Workspace</div>
      <nav className="primary-nav" aria-label="Main navigation">
        {navigation.map(({ id, label, icon: Icon }) => (
          <button
            aria-label={label}
            className={`nav-item${activePage === id ? ' active' : ''}`}
            key={id}
            onClick={() => onNavigate(id)}
            title={label}
            type="button"
          >
            <Icon aria-hidden="true" size={18} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-note">
        <span className="sidebar-note-icon"><CheckCircle2 size={18} aria-hidden="true" /></span>
        <strong>Keep the team in sync</strong>
        <span>Small steps make big work feel manageable.</span>
      </div>
      {currentUser && (
        <div className="sidebar-profile">
          <Avatar member={currentUser} />
          <div className="profile-copy">
            <strong>{currentUser.name}</strong>
            <span>{currentUser.role}</span>
          </div>
          <ChevronDown size={16} aria-hidden="true" />
        </div>
      )}
    </aside>
  )
}
