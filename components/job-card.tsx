'use client'

import { useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { MapPin, Briefcase, ExternalLink, Bookmark, Check, Clock } from 'lucide-react'
import { toast } from 'sonner'
import { computeMatchScore, profileHasSkills } from '@/lib/matching'

interface Job {
  id: string
  title: string
  company: string
  location: string
  job_type: string
  work_mode: string
  source: string
  apply_url: string
  is_startup: boolean
  is_indian: boolean
  salary_min?: number
  salary_max?: number
  posted_at: string
  description: string
  skills_required?: string[]
}

interface JobCardProps {
  job: Job
  profile: any
  isSaved?: boolean
  onSave?: (jobId: string) => void
}

// Deterministic color from company name
function avatarColor(name: string): string {
  const palette = [
    '#6e9bff', '#a78bfa', '#34d399', '#fbbf24',
    '#f87171', '#38bdf8', '#fb923c', '#e879f9',
  ]
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) & 0xffffffff
  return palette[Math.abs(h) % palette.length]
}

function CompanyAvatar({ name }: { name: string }) {
  const color = avatarColor(name)
  return (
    <div style={{
      width: 42, height: 42, borderRadius: 12, flexShrink: 0,
      background: `${color}18`,
      border: `1.5px solid ${color}35`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 17, fontWeight: 700, color,
      letterSpacing: '-0.02em',
    }}>
      {name.charAt(0).toUpperCase()}
    </div>
  )
}

function MatchBadge({ job, profile }: { job: Job; profile: any }) {
  if (!profile) return null
  if (!profileHasSkills(profile)) {
    return (
      <a href="/profile" style={{
        fontSize: 11, color: 'var(--text-muted)', textDecoration: 'none',
        borderBottom: '1px dashed var(--border-strong)', whiteSpace: 'nowrap',
      }}>
        Add skills
      </a>
    )
  }
  const score = computeMatchScore(job, profile)
  const [bg, color, label] =
    score >= 80 ? ['var(--success-subtle)', 'var(--success)', `${score}% match`]
    : score >= 60 ? ['var(--accent-subtle)', 'var(--accent)', `${score}% match`]
    : score >= 40 ? ['var(--warning-subtle)', 'var(--warning)', `${score}% match`]
    : ['var(--bg-tertiary)', 'var(--text-muted)', `${score}%`]

  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '3px 8px', borderRadius: 99,
      background: bg, color,
      fontSize: 11, fontWeight: 700, letterSpacing: '0.01em',
      whiteSpace: 'nowrap', flexShrink: 0,
    }}>
      {label}
    </span>
  )
}

function formatSalary(min?: number, max?: number) {
  if (!min && !max) return null
  const fmt = (n: number) =>
    n >= 100000 ? `₹${(n / 100000).toFixed(n % 100000 === 0 ? 0 : 1)}L`
    : `₹${(n / 1000).toFixed(0)}K`
  if (min && max) return `${fmt(min)}–${fmt(max)}`
  if (min) return `${fmt(min)}+`
  return `≤ ${fmt(max!)}`
}

const SOURCE_COLORS: Record<string, string> = {
  remotive:   '#34d399',
  arbeitnow:  '#fbbf24',
  greenhouse: '#6e9bff',
  themuse:    '#e879f9',
  remoteok:   '#f87171',
  jsearch:    '#38bdf8',
  yc:         '#fb923c',
  wellfound:  '#a78bfa',
}

const MODE_BADGE: Record<string, string> = {
  remote: 'badge-green',
  hybrid: 'badge-amber',
  onsite: 'badge-default',
}

export default function JobCard({ job, profile, isSaved: init = false, onSave }: JobCardProps) {
  const [saved, setSaved] = useState(init)
  const [saving, setSaving] = useState(false)

  const timeAgo = job.posted_at
    ? formatDistanceToNow(new Date(job.posted_at), { addSuffix: true })
    : null
  const salary = formatSalary(job.salary_min, job.salary_max)

  const typeLabel = job.job_type === 'fulltime' ? 'Full-time'
    : job.job_type ? job.job_type.charAt(0).toUpperCase() + job.job_type.slice(1)
    : ''

  const sourceColor = SOURCE_COLORS[job.source] ?? 'var(--text-muted)'

  async function handleSave() {
    if (saved || saving) return
    setSaving(true)
    setSaved(true)
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_id: job.id }),
      })
      if (!res.ok) throw new Error()
      toast.success('Saved to tracker')
      onSave?.(job.id)
    } catch {
      setSaved(false)
      toast.error('Failed to save')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="card job-card" style={{
      padding: 20, display: 'flex', flexDirection: 'column', gap: 14,
    }}>
      {/* Header: avatar + title + match */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <CompanyAvatar name={job.company || '?'} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{
            fontSize: 12, fontWeight: 500, color: 'var(--text-muted)',
            marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {job.company}
          </p>
          <h3 style={{
            fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.3,
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
          }}>
            {job.title}
          </h3>
        </div>
        <MatchBadge job={job} profile={profile} />
      </div>

      {/* Meta: location + type */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        {job.location && (
          <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--text-secondary)' }}>
            <MapPin style={{ width: 12, height: 12, flexShrink: 0, color: 'var(--text-muted)' }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 160 }}>{job.location}</span>
          </span>
        )}
        {typeLabel && (
          <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--text-secondary)' }}>
            <Briefcase style={{ width: 12, height: 12, flexShrink: 0, color: 'var(--text-muted)' }} />
            {typeLabel}
          </span>
        )}
        {timeAgo && (
          <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--text-muted)' }}>
            <Clock style={{ width: 12, height: 12, flexShrink: 0 }} />
            {timeAgo}
          </span>
        )}
      </div>

      {/* Tags row */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {job.work_mode && (
          <span className={`badge ${MODE_BADGE[job.work_mode] ?? 'badge-default'}`} style={{ textTransform: 'capitalize' }}>
            {job.work_mode}
          </span>
        )}
        {job.is_startup && <span className="badge badge-blue">Startup</span>}
        {job.is_indian && <span className="badge badge-amber">India</span>}
        {/* Source chip */}
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          height: 22, padding: '0 8px', borderRadius: 6,
          fontSize: 11, fontWeight: 600,
          background: `${sourceColor}14`,
          color: sourceColor,
          border: `1px solid ${sourceColor}28`,
          textTransform: 'capitalize',
        }}>
          {job.source}
        </span>
      </div>

      {/* Footer: salary + actions */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', gap: 8 }}>
        {salary
          ? <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{salary}</span>
          : <span />
        }
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            onClick={handleSave}
            disabled={saved || saving}
            className="btn btn-secondary"
            style={{
              height: 32, padding: '0 12px', fontSize: 12, gap: 5,
              ...(saved && { color: 'var(--success)', borderColor: 'var(--success)' }),
            }}
          >
            {saved
              ? <><Check style={{ width: 12, height: 12 }} />Saved</>
              : <><Bookmark style={{ width: 12, height: 12 }} />Save</>
            }
          </button>
          <a
            href={job.apply_url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
            style={{ height: 32, padding: '0 14px', fontSize: 12, gap: 5, textDecoration: 'none' }}
          >
            Apply <ExternalLink style={{ width: 11, height: 11 }} />
          </a>
        </div>
      </div>
    </div>
  )
}
