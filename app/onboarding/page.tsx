'use client'

import { useState, KeyboardEvent } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { X, Loader2, ArrowRight } from 'lucide-react'

const JOB_TYPES = ['internship', 'fulltime', 'contract']
const WORK_MODES = ['remote', 'hybrid', 'onsite', 'any']
const EXPERIENCE = ['fresher', '0-1 years', '1-3 years', '3-5 years', '5+ years']

export default function OnboardingPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const [name, setName]         = useState('')
  const [skillInput, setSkillInput] = useState('')
  const [skills, setSkills]     = useState<string[]>([])
  const [experience, setExperience] = useState('fresher')
  const [jobType, setJobType]   = useState('fulltime')
  const [workMode, setWorkMode] = useState('any')
  const [minSalary, setMinSalary] = useState('')

  function addSkill() {
    const s = skillInput.trim()
    if (s && !skills.includes(s)) setSkills([...skills, s])
    setSkillInput('')
  }

  function handleSkillKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') { e.preventDefault(); addSkill() }
  }

  async function handleSave() {
    if (!name.trim()) { toast.error('Please enter your name'); return }
    setLoading(true)
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          skills,
          job_types: [jobType],
          work_mode: workMode,
          salary_min: minSalary ? parseFloat(minSalary) : 0,
        }),
      })
      if (!res.ok) throw new Error('Save failed')
      toast.success('Profile saved!')
      router.push('/jobs')
    } catch { toast.error('Failed to save profile') }
    finally { setLoading(false) }
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      backgroundColor: 'var(--bg-primary)', padding: 24,
    }}>
      <div style={{ width: '100%', maxWidth: 520 }}>
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <span style={{ fontSize: 22, fontWeight: 600, color: 'var(--accent)' }}>Jobrr</span>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)', marginTop: 20, marginBottom: 6 }}>
            Set up your profile
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
            Tell us what you're looking for so we can calculate match scores
          </p>
        </div>

        <div style={{
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border)',
          borderRadius: 16, padding: 32,
          boxShadow: 'var(--shadow-card)',
          display: 'flex', flexDirection: 'column', gap: 24,
        }}>
          {/* Name */}
          <OnboardField label="Full name *">
            <input
              className="input-base"
              placeholder="Aditya Aman"
              value={name}
              onChange={e => setName(e.target.value)}
              autoFocus
            />
          </OnboardField>

          {/* Skills */}
          <OnboardField label="Skills">
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="input-base"
                placeholder="Python, React, ML… press Enter to add"
                value={skillInput}
                onChange={e => setSkillInput(e.target.value)}
                onKeyDown={handleSkillKey}
                style={{ flex: 1 }}
              />
              <button type="button" onClick={addSkill} className="btn btn-secondary" style={{ flexShrink: 0 }}>
                Add
              </button>
            </div>
            {skills.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {skills.map(s => (
                  <span key={s} className="badge badge-blue" style={{ display: 'flex', alignItems: 'center', gap: 4, paddingRight: 6 }}>
                    {s}
                    <button onClick={() => setSkills(skills.filter(x => x !== s))}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', lineHeight: 1, padding: 0 }}>
                      <X style={{ width: 11, height: 11 }} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </OnboardField>

          {/* Experience */}
          <OnboardField label="Experience level">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {EXPERIENCE.map(lvl => (
                <button key={lvl} type="button" onClick={() => setExperience(lvl)}
                  className={`pill${experience === lvl ? ' pill-active' : ''}`}
                  style={{ height: 32, fontSize: 13 }}>
                  {lvl}
                </button>
              ))}
            </div>
          </OnboardField>

          {/* Job type */}
          <OnboardField label="Looking for">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {JOB_TYPES.map(t => (
                <button key={t} type="button" onClick={() => setJobType(t)}
                  className={`pill${jobType === t ? ' pill-active' : ''}`}
                  style={{ height: 32, fontSize: 13 }}>
                  {t === 'fulltime' ? 'Full-time' : t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </OnboardField>

          {/* Work mode */}
          <OnboardField label="Work mode">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {WORK_MODES.map(m => (
                <button key={m} type="button" onClick={() => setWorkMode(m)}
                  className={`pill${workMode === m ? ' pill-active' : ''}`}
                  style={{ height: 32, fontSize: 13 }}>
                  {m.charAt(0).toUpperCase() + m.slice(1)}
                </button>
              ))}
            </div>
          </OnboardField>

          {/* Min salary */}
          <OnboardField label="Minimum salary (LPA) — optional">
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
          </OnboardField>

          <button onClick={handleSave} disabled={loading} className="btn btn-primary"
            style={{ height: 46, fontSize: 15, marginTop: 4, display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
            {loading
              ? <Loader2 style={{ width: 16, height: 16, animation: 'spin 1s linear infinite' }} />
              : <ArrowRight style={{ width: 16, height: 16 }} />
            }
            {loading ? 'Saving…' : 'Go to Jobs'}
          </button>
        </div>
      </div>
    </div>
  )
}

function OnboardField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>
        {label}
      </p>
      {children}
    </div>
  )
}
