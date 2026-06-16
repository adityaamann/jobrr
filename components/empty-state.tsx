import type { LucideIcon } from 'lucide-react'

interface EmptyStateProps {
  icon: LucideIcon
  heading: string
  subtext: string
  action?: { label: string; onClick: () => void }
}

export function EmptyState({ icon: Icon, heading, subtext, action }: EmptyStateProps) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', padding: '80px 24px', textAlign: 'center',
    }}>
      <Icon style={{ width: 48, height: 48, color: 'var(--text-muted)', marginBottom: 20 }} strokeWidth={1.5} />
      <h3 style={{ fontSize: 18, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 8 }}>{heading}</h3>
      <p style={{ fontSize: 14, color: 'var(--text-secondary)', maxWidth: 320 }}>{subtext}</p>
      {action && (
        <button
          onClick={action.onClick}
          className="btn btn-primary"
          style={{ marginTop: 24 }}
        >
          {action.label}
        </button>
      )}
    </div>
  )
}
