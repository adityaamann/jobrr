'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { Loader2, Sun, Moon } from 'lucide-react'
import { Skeleton } from '@/components/skeleton'
import { useTheme } from 'next-themes'

const JOB_TYPES = ['internship', 'fulltime', 'contract', 'any']
const WORK_MODES = ['remote', 'hybrid', 'onsite', 'any']
const EXPERIENCE = ['fresher', '0-1 years', '1-3 years', '3-5 years', '5+ years']

export default function ProfilePage() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving]   = useState(false)

  const [name, setName]           = useState('')
  const [skills, setSkills]       = useState('')
  const [jobType, setJobType]     = useState('any')
  const [workMode, setWorkMode]   = useState('any')
  const [minSalary, setMinSalary] = useState('')
  const [experience, setExperience] = useState('fresher')
  const [bio, setBio]             = useState('')

  useEffect(() => {
    fetch('/api/profile').then(r => r.json()).then(p => {
      if (p?.id) {
        setName(p.name || '')
        setSkills((p.skills || []).join(', '))
        // job_types is an array — pick the first non-empty entry, or 'any'
        const jt = (p.job_types || []).find((t: string) => t) || 'any'
        setJobType(jt)
        setWorkMode(p.work_mode || 'any')
        setMinSalary(p.salary_min ? String(p.salary_min) : '')
        setExperience(p.experience_years != null ? String(p.experience_years) : 'fresher')
        setBio(p.bio || '')
      }
      setLoading(false)
    })
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          skills: skills.split(',').map(s => s.trim()).filter(Boolean),
          // API expects job_types (array) and work_mode
          job_types: jobType === 'any' ? ['internship', 'fulltime', 'contract'] : [jobType],
          work_mode: workMode,
          salary_min: minSalary ? parseFloat(minSalary) : 0,
        }),
      })
      if (!res.ok) throw new Error('Save failed')
      toast.success('Profile updated')
    } catch { toast.error('Failed to save profile') }
    finally { setSaving(false) }
  }

  const initials = name.trim().split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?'

  return (
    <div className="page-enter" style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary)', padding: '32px 24px' }}>
      <div style={{ maxWidth: 680, margin: '0 auto' }}>
        <h1 style={{ fontSize: 28, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 28 }}>Profile</h1>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <Skeleton height={80} style={{ borderRadius: 12 }} />
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} height={44} style={{ borderRadius: 10 }} />)}
          </div>
        ) : (
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            {/* Avatar + name */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 20,
              padding: 20, borderRadius: 12,
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
            }}>
              <div style={{
                width: 56, height: 56, borderRadius: 9999, flexShrink: 0,
                backgroundColor: 'var(--accent)', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 20, fontWeight: 600,
              }}>{initials}</div>
              <div style={{ flex: 1 }}>
                <input
                  className="input-base"
                  style={{ fontWeight: 500, fontSize: 16 }}
                  placeholder="Your full name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                />
              </div>
            </div>

            <Field label="Bio">
              <textarea
                className="input-base"
                style={{ minHeight: 88, resize: 'vertical', padding: '10px 12px' }}
                placeholder="Brief intro about yourself (optional)"
                value={bio}
                onChange={e => setBio(e.target.value)}
              />
            </Field>

            <Field label="Skills">
              <input
                className="input-base"
                placeholder="Python, React, TypeScript, Machine Learning…"
                value={skills}
                onChange={e => setSkills(e.target.value)}
              />
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                Comma-separated. Used to calculate match scores on job listings.
              </p>
            </Field>

            <Field label="Experience level">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {EXPERIENCE.map(lvl => (
                  <button key={lvl} type="button" onClick={() => setExperience(lvl)}
                    className={`pill${experience === lvl ? ' pill-active' : ''}`}
                    style={{ height: 32, fontSize: 13 }}>
                    {lvl}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Preferred job type">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {JOB_TYPES.map(t => (
                  <button key={t} type="button" onClick={() => setJobType(t)}
                    className={`pill${jobType === t ? ' pill-active' : ''}`}
                    style={{ height: 32, fontSize: 13 }}>
                    {t === 'fulltime' ? 'Full-time' : t.charAt(0).toUpperCase() + t.slice(1)}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Preferred work mode">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {WORK_MODES.map(m => (
                  <button key={m} type="button" onClick={() => setWorkMode(m)}
                    className={`pill${workMode === m ? ' pill-active' : ''}`}
                    style={{ height: 32, fontSize: 13 }}>
                    {m.charAt(0).toUpperCase() + m.slice(1)}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Minimum salary (LPA)">
              <div style={{ position: 'relative', maxWidth: 200 }}>
                <span style={{
                  position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
                  fontSize: 14, color: 'var(--text-muted)', pointerEvents: 'none',
                }}>₹</span>
                <input
                  className="input-base"
                  style={{ paddingLeft: 28 }}
                  type="number" min="0" step="0.5"
                  placeholder="e.g. 12"
                  value={minSalary}
                  onChange={e => setMinSalary(e.target.value)}
                />
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                Leave blank to see all salary ranges
              </p>
            </Field>

            <Field label="Appearance">
              {mounted && (
                <div style={{ display: 'flex', gap: 10 }}>
                  {(['light', 'dark'] as const).map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTheme(t)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 8,
                        height: 40, padding: '0 16px', borderRadius: 10,
                        border: `1.5px solid ${theme === t ? 'var(--accent)' : 'var(--border)'}`,
                        backgroundColor: theme === t ? 'var(--accent-subtle)' : 'var(--bg-secondary)',
                        color: theme === t ? 'var(--accent)' : 'var(--text-secondary)',
                        fontSize: 13, fontWeight: theme === t ? 600 : 400,
                        cursor: 'pointer', transition: 'all 150ms ease',
                      }}
                    >
                      {t === 'light'
                        ? <Sun style={{ width: 15, height: 15 }} />
                        : <Moon style={{ width: 15, height: 15 }} />
                      }
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </button>
                  ))}
                </div>
              )}
            </Field>

            <div style={{ paddingTop: 4 }}>
              <button type="submit" disabled={saving} className="btn btn-primary" style={{ height: 44, padding: '0 32px' }}>
                {saving && <Loader2 style={{ width: 14, height: 14, animation: 'spin 1s linear infinite' }} />}
                Save profile
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>
        {label}
      </p>
      {children}
    </div>
  )
}
