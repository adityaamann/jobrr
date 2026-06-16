'use client'

import React, { useState, useEffect } from 'react'
import { DndContext, DragEndEvent, DragOverlay, PointerSensor, useSensor, useSensors, useDroppable } from '@dnd-kit/core'
import { useDraggable } from '@dnd-kit/core'
import { formatDistanceToNow } from 'date-fns'
import { toast } from 'sonner'
import { X, Calendar, ExternalLink, Layers } from 'lucide-react'
import { Skeleton } from '@/components/skeleton'
import { EmptyState } from '@/components/empty-state'

type Status = 'saved' | 'applied' | 'screening' | 'interview' | 'offer' | 'rejected'

const COLUMNS: { id: Status; label: string; accent: string }[] = [
  { id: 'saved',     label: 'Saved',     accent: 'var(--border-strong)' },
  { id: 'applied',   label: 'Applied',   accent: 'var(--accent)' },
  { id: 'screening', label: 'Screening', accent: 'var(--warning)' },
  { id: 'interview', label: 'Interview', accent: '#c084fc' },
  { id: 'offer',     label: 'Offer',     accent: 'var(--success)' },
  { id: 'rejected',  label: 'Rejected',  accent: 'var(--danger)' },
]

const STATUS_CLASS: Record<Status, string> = {
  saved: 'badge-default', applied: 'badge-blue', screening: 'badge-amber',
  interview: 'badge-default', offer: 'badge-green', rejected: 'badge-red',
}

function AppCard({ app, onClick }: { app: any; onClick: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: String(app.id), data: { app } })
  const cardStyle: React.CSSProperties = {
    padding: '12px 14px', cursor: 'grab', userSelect: 'none',
    opacity: isDragging ? 0.4 : 1,
    backgroundColor: 'var(--bg-secondary)',
    borderRadius: 10,
    transform: transform ? `translate(${transform.x}px,${transform.y}px)` : undefined,
  }
  return (
    <div ref={setNodeRef} {...listeners} {...attributes} onClick={onClick}
      className="card" style={cardStyle}
    >
      <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', lineHeight: 1.35, marginBottom: 3 }}>{app.title}</p>
      <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{app.company}</p>
      <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
        {app.created_at ? formatDistanceToNow(new Date(app.created_at), { addSuffix: true }) : ''}
      </p>
    </div>
  )
}

function Column({ col, apps, onCardClick }: { col: typeof COLUMNS[0]; apps: any[]; onCardClick: (a: any) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: col.id })
  return (
    <div style={{ minWidth: 280, width: 280, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 10, borderBottom: `2px solid ${col.accent}` }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{col.label}</span>
        <span className="badge badge-default" style={{ fontSize: 11 }}>{apps.length}</span>
      </div>
      <div ref={setNodeRef} style={{
        display: 'flex', flexDirection: 'column', gap: 8,
        minHeight: 80, borderRadius: 10, padding: 4, transition: 'background 150ms',
        backgroundColor: isOver ? 'var(--bg-tertiary)' : 'transparent',
      }}>
        {apps.map(app => <AppCard key={app.id} app={app} onClick={() => onCardClick(app)} />)}
      </div>
    </div>
  )
}

export default function TrackerPage() {
  const [apps, setApps]   = useState<any[]>([])
  const [sel, setSel]     = useState<any | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [loading, setLoading]   = useState(true)
  const [saving, setSaving]     = useState(false)
  const [notes, setNotes]       = useState('')
  const [nextStep, setNextStep] = useState('')
  const [reminder, setReminder] = useState('')
  const [editStatus, setEditStatus] = useState<Status>('saved')

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  useEffect(() => {
    fetch('/api/applications').then(r => r.json()).then(d => { if (Array.isArray(d)) setApps(d) }).finally(() => setLoading(false))
  }, [])

  function openCard(app: any) {
    setSel(app); setNotes(app.notes || ''); setNextStep(app.next_step || '')
    setReminder(app.reminder_date || ''); setEditStatus(app.status as Status)
  }

  async function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null)
    if (!over) return
    const id = active.id as string
    const newStatus = over.id as Status
    const app = apps.find(a => String(a.id) === id)
    if (!app || app.status === newStatus) return
    setApps(prev => prev.map(a => String(a.id) === id ? { ...a, status: newStatus } : a))
    try {
      await fetch('/api/applications', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: parseInt(id), status: newStatus }),
      })
    } catch {
      setApps(prev => prev.map(a => String(a.id) === id ? { ...a, status: app.status } : a))
      toast.error('Update failed')
    }
  }

  async function handleSave() {
    if (!sel) return
    setSaving(true)
    try {
      await fetch('/api/applications', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: sel.id, status: editStatus, notes, next_step: nextStep, reminder_date: reminder || null }),
      })
      setApps(prev => prev.map(a => a.id === sel.id ? { ...a, status: editStatus, notes, next_step: nextStep, reminder_date: reminder } : a))
      setSel(null); toast.success('Saved')
    } catch { toast.error('Failed to save') }
    finally { setSaving(false) }
  }

  async function handleDelete() {
    if (!sel) return
    try {
      await fetch('/api/applications', {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: sel.id }),
      })
      setApps(prev => prev.filter(a => a.id !== sel.id)); setSel(null); toast.success('Removed')
    } catch { toast.error('Failed') }
  }

  const activeApp = apps.find(a => String(a.id) === activeId)

  if (loading) return (
    <div style={{ padding: '32px 24px' }}>
      <Skeleton height={28} width={200} style={{ marginBottom: 24 }} />
      <div style={{ display: 'flex', gap: 16, overflowX: 'auto' }}>
        {COLUMNS.map(c => (
          <div key={c.id} style={{ minWidth: 280 }}>
            <Skeleton height={14} style={{ marginBottom: 12 }} />
            {[1,2].map(i => <Skeleton key={i} height={80} style={{ marginBottom: 8, borderRadius: 10 }} />)}
          </div>
        ))}
      </div>
    </div>
  )

  return (
    <div className="page-enter" style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary)', padding: '32px 24px' }}>
      <div style={{ maxWidth: 1800, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <h1 style={{ fontSize: 28, fontWeight: 600, color: 'var(--text-primary)' }}>Application Tracker</h1>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {COLUMNS.map(col => {
              const cnt = apps.filter(a => a.status === col.id).length
              return cnt > 0 ? (
                <span key={col.id} className="badge" style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
                  {col.label}: <strong style={{ color: 'var(--text-primary)', marginLeft: 4 }}>{cnt}</strong>
                </span>
              ) : null
            })}
          </div>
        </div>

        {apps.length === 0
          ? <EmptyState icon={Layers} heading="No applications yet" subtext="Save jobs from the Jobs page to start tracking" action={{ label: 'Browse jobs', onClick: () => window.location.href = '/jobs' }} />
          : (
          <DndContext sensors={sensors} onDragStart={e => setActiveId(e.active.id as string)} onDragEnd={handleDragEnd}>
            <div style={{ display: 'flex', gap: 16, overflowX: 'auto', paddingBottom: 24 }}>
              {COLUMNS.map(col => (
                <Column key={col.id} col={col} apps={apps.filter(a => a.status === col.id)} onCardClick={openCard} />
              ))}
            </div>
            <DragOverlay>
              {activeApp && (
                <div className="card" style={{ padding: '12px 14px', width: 260, transform: 'rotate(2deg)', boxShadow: 'var(--shadow-elevated)', borderRadius: 10 }}>
                  <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{activeApp.title}</p>
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{activeApp.company}</p>
                </div>
              )}
            </DragOverlay>
          </DndContext>
        )}
      </div>

      {/* Detail panel */}
      {sel && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 100,
          display: 'flex', justifyContent: 'flex-end',
        }}>
          <div onClick={() => setSel(null)} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.4)' }} />
          <div style={{
            position: 'relative', width: '100%', maxWidth: 440,
            backgroundColor: 'var(--bg-secondary)',
            borderLeft: '1px solid var(--border)',
            overflowY: 'auto', padding: 28,
            display: 'flex', flexDirection: 'column', gap: 20,
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)' }}>{sel.title}</h2>
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 2 }}>{sel.company}</p>
              </div>
              <button onClick={() => setSel(null)} className="btn btn-ghost" style={{ padding: '4px 8px', height: 32 }}>
                <X style={{ width: 16, height: 16 }} />
              </button>
            </div>

            <div>
              <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Status</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {COLUMNS.map(col => (
                  <button key={col.id} onClick={() => setEditStatus(col.id)}
                    className={`pill${editStatus === col.id ? ' pill-active' : ''}`}
                    style={{ height: 30, fontSize: 13 }}>
                    {col.label}
                  </button>
                ))}
              </div>
            </div>

            {[
              { label: 'Notes', value: notes, set: setNotes, multi: true, ph: 'Notes about this application…' },
              { label: 'Next step', value: nextStep, set: setNextStep, multi: false, ph: 'e.g. Complete take-home assignment' },
            ].map(({ label, value, set, multi, ph }) => (
              <div key={label}>
                <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>{label}</p>
                {multi
                  ? <textarea value={value} onChange={e => (set as any)(e.target.value)} placeholder={ph}
                      className="input-base"
                      style={{ height: 'auto', minHeight: 90, resize: 'vertical', padding: '10px 12px' }} />
                  : <input value={value} onChange={e => (set as any)(e.target.value)} placeholder={ph} className="input-base" />
                }
              </div>
            ))}

            <div>
              <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Calendar style={{ width: 12, height: 12 }} /> Reminder date
              </p>
              <input type="date" value={reminder} onChange={e => setReminder(e.target.value)}
                className="input-base" style={{ colorScheme: 'dark' }} />
            </div>

            {sel.apply_url && (
              <a href={sel.apply_url} target="_blank" rel="noopener noreferrer"
                style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--accent)', textDecoration: 'none' }}>
                <ExternalLink style={{ width: 13, height: 13 }} /> View job posting
              </a>
            )}

            <div style={{ display: 'flex', gap: 8, paddingTop: 4 }}>
              <button onClick={handleSave} disabled={saving} className="btn btn-primary" style={{ flex: 1 }}>
                {saving ? 'Saving…' : 'Save changes'}
              </button>
              <button onClick={handleDelete} className="btn btn-danger">
                <X style={{ width: 14, height: 14 }} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
