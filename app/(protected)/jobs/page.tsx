'use client'

import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { Search, X, SlidersHorizontal } from 'lucide-react'
import JobCard from '@/components/job-card'
import { JobCardSkeleton } from '@/components/skeleton'
import { EmptyState } from '@/components/empty-state'
import { computeMatchScore, profileHasSkills } from '@/lib/matching'

type Sort = 'newest' | 'best_match' | 'salary'

// ── Filter select component ───────────────────────────────────────────────────
function FilterSelect({
  label, value, onChange, options,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string }[]
}) {
  const active = value !== ''
  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        style={{
          appearance: 'none', WebkitAppearance: 'none',
          height: 34, borderRadius: 8,
          border: `1.5px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
          backgroundColor: active ? 'var(--accent)' : 'var(--bg-secondary)',
          color: active ? '#fff' : 'var(--text-primary)',
          padding: '0 30px 0 11px',
          fontSize: 13, fontWeight: 500, cursor: 'pointer',
          outline: 'none', transition: 'all 0.15s',
        }}
      >
        <option value="">{label}: All</option>
        {options.map(o => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <span style={{
        position: 'absolute', right: 9, pointerEvents: 'none',
        color: active ? 'rgba(255,255,255,0.8)' : 'var(--text-muted)',
        fontSize: 10, lineHeight: 1,
      }}>▾</span>
    </div>
  )
}

// ── Sort chip ─────────────────────────────────────────────────────────────────
function SortChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        height: 30, padding: '0 12px', borderRadius: 6,
        border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
        backgroundColor: active ? 'var(--accent)' : 'transparent',
        color: active ? '#fff' : 'var(--text-secondary)',
        fontSize: 12, fontWeight: 500, cursor: 'pointer',
        transition: 'all 0.15s',
      }}
    >{label}</button>
  )
}

export default function JobsPage() {
  const [jobs, setJobs]       = useState<any[]>([])
  const [profile, setProfile] = useState<any>(null)
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set())
  const [total, setTotal]     = useState(0)
  const [page, setPage]       = useState(1)
  const [pages, setPages]     = useState(1)
  const [loading, setLoading] = useState(true)

  const [searchInput, setSearchInput] = useState('')
  const [q, setQ]           = useState('')
  const [jobType, setJobType]   = useState('')
  const [workMode, setWorkMode] = useState('')
  const [market, setMarket]     = useState('')
  const [source, setSource]     = useState('')
  const [isStartup, setIsStartup] = useState(false)
  const [minMatch, setMinMatch] = useState(0)
  const [sort, setSort]         = useState<Sort>('newest')
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    fetch('/api/profile').then(r => r.json()).then(setProfile)
    fetch('/api/applications').then(r => r.json()).then((apps: any[]) => {
      if (Array.isArray(apps)) setSavedIds(new Set(apps.map((a: any) => a.job_id)))
    })
  }, [])

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (searchInput.length === 0) { setQ(''); return }
    if (searchInput.length < 2) return
    debounceRef.current = setTimeout(() => setQ(searchInput), 300)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [searchInput])

  const fetchJobs = useCallback(async (pg = 1) => {
    setLoading(true)
    const serverSort = sort === 'best_match' ? 'newest' : sort
    const params = new URLSearchParams({
      page: String(pg), sort: serverSort,
      ...(q && { q }),
      ...(jobType && { job_type: jobType }),
      ...(workMode && { work_mode: workMode }),
      ...(market && { market }),
      ...(source && { source }),
      ...(isStartup && { is_startup: 'true' }),
    })
    try {
      const d = await fetch(`/api/jobs?${params}`).then(r => r.json())
      setJobs(d.jobs || []); setTotal(d.total || 0)
      setPage(d.page || 1); setPages(d.pages || 1)
    } finally { setLoading(false) }
  }, [q, jobType, workMode, market, source, isStartup, sort])

  useEffect(() => { fetchJobs(1) }, [fetchJobs])

  // Apply match score + client-side sort/filter
  const displayedJobs = useMemo(() => {
    const hasSkills = profileHasSkills(profile)
    const withScores = jobs.map(job => ({
      ...job,
      _score: hasSkills ? computeMatchScore(job, profile) : null,
    }))
    let result = withScores
    if (minMatch > 0 && hasSkills) {
      result = withScores.filter(j => (j._score ?? 0) >= minMatch)
    }
    if (sort === 'best_match' && hasSkills) {
      result = [...result].sort((a, b) => (b._score ?? 0) - (a._score ?? 0))
    }
    return result
  }, [jobs, profile, minMatch, sort])

  const hasActiveFilters = !!(q || jobType || workMode || market || source || isStartup || minMatch > 0)

  function clearAll() {
    setQ(''); setSearchInput(''); setJobType(''); setWorkMode('')
    setMarket(''); setSource(''); setIsStartup(false); setMinMatch(0)
  }

  return (
    <div className="page-enter" style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary)' }}>

      {/* ── Sticky filter bar ── */}
      <div style={{
        position: 'sticky', top: 56, zIndex: 40,
        backgroundColor: 'var(--bg-primary)',
        borderBottom: '1px solid var(--border)',
        padding: '12px 24px',
      }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 10 }}>

          {/* Search */}
          <div style={{ position: 'relative' }}>
            <Search style={{
              position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
              width: 16, height: 16, color: 'var(--text-muted)', pointerEvents: 'none',
            }} />
            <input
              className="input-base"
              style={{ height: 42, paddingLeft: 42, paddingRight: searchInput ? 36 : 12, borderRadius: 10, fontSize: 14 }}
              placeholder="Search by job title, company, or skill…"
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  if (debounceRef.current) clearTimeout(debounceRef.current)
                  setQ(searchInput)
                }
              }}
            />
            {searchInput && (
              <button
                onClick={() => { setSearchInput(''); setQ('') }}
                style={{
                  position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: 'var(--text-muted)', padding: 2, display: 'flex',
                }}
              >
                <X style={{ width: 15, height: 15 }} />
              </button>
            )}
          </div>

          {/* Filter row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <SlidersHorizontal style={{ width: 14, height: 14, color: 'var(--text-muted)', flexShrink: 0 }} />

            <FilterSelect
              label="Type" value={jobType} onChange={setJobType}
              options={[
                { value: 'internship', label: 'Internship' },
                { value: 'fulltime',   label: 'Full-time' },
                { value: 'contract',   label: 'Contract' },
              ]}
            />
            <FilterSelect
              label="Mode" value={workMode} onChange={setWorkMode}
              options={[
                { value: 'remote', label: 'Remote' },
                { value: 'hybrid', label: 'Hybrid' },
                { value: 'onsite', label: 'Onsite' },
              ]}
            />
            <FilterSelect
              label="Market" value={market} onChange={setMarket}
              options={[
                { value: 'india',  label: 'India' },
                { value: 'global', label: 'Global' },
              ]}
            />
            <FilterSelect
              label="Source" value={source} onChange={setSource}
              options={[
                { value: 'jsearch',    label: 'JSearch' },
                { value: 'remotive',   label: 'Remotive' },
                { value: 'arbeitnow',  label: 'Arbeitnow' },
                { value: 'greenhouse', label: 'Greenhouse' },
                { value: 'themuse',    label: 'The Muse' },
                { value: 'remoteok',   label: 'RemoteOK' },
              ]}
            />
            <FilterSelect
              label="Match" value={String(minMatch)} onChange={v => setMinMatch(Number(v))}
              options={[
                { value: '40',  label: '40%+' },
                { value: '60',  label: '60%+' },
                { value: '80',  label: '80%+' },
              ]}
            />

            {/* Startups toggle */}
            <button
              onClick={() => setIsStartup(!isStartup)}
              style={{
                height: 34, padding: '0 11px', borderRadius: 8,
                border: `1.5px solid ${isStartup ? 'var(--accent)' : 'var(--border)'}`,
                backgroundColor: isStartup ? 'var(--accent)' : 'var(--bg-secondary)',
                color: isStartup ? '#fff' : 'var(--text-primary)',
                fontSize: 13, fontWeight: 500, cursor: 'pointer',
                transition: 'all 0.15s',
              }}
            >Startups</button>

            {/* Clear */}
            {hasActiveFilters && (
              <button
                onClick={clearAll}
                style={{
                  height: 34, padding: '0 11px', borderRadius: 8,
                  border: '1.5px solid var(--border)',
                  backgroundColor: 'transparent',
                  color: 'var(--text-muted)',
                  fontSize: 13, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 4,
                }}
              >
                <X style={{ width: 12, height: 12 }} /> Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Content ── */}
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 24px 32px' }}>

        {/* Count + sort */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          marginTop: 20, marginBottom: 16,
        }}>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0 }}>
            {loading
              ? 'Loading…'
              : <>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                    {minMatch > 0 ? displayedJobs.length : total.toLocaleString()}
                  </span>
                  {' jobs'}
                  {minMatch > 0 && <span style={{ color: 'var(--text-muted)' }}> matching {minMatch}%+</span>}
                </>
            }
          </p>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', marginRight: 2 }}>Sort:</span>
            {(['newest', 'best_match', 'salary'] as Sort[]).map(s => (
              <SortChip key={s}
                label={s === 'newest' ? 'Newest' : s === 'best_match' ? 'Best match' : 'Salary'}
                active={sort === s}
                onClick={() => setSort(s)}
              />
            ))}
          </div>
        </div>

        {/* Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {loading
            ? Array.from({ length: 9 }).map((_, i) => <JobCardSkeleton key={i} />)
            : displayedJobs.length === 0
            ? <div style={{ gridColumn: '1 / -1' }}>
                <EmptyState
                  icon={Search}
                  heading="No jobs found"
                  subtext={
                    q
                      ? `No results for "${q}" — try different keywords or broader filters`
                      : minMatch > 0
                      ? `No jobs match ${minMatch}%+ on this page — try lowering the match threshold`
                      : 'Try adjusting your filters'
                  }
                  action={{ label: 'Clear all filters', onClick: clearAll }}
                />
              </div>
            : displayedJobs.map(job => (
                <JobCard key={job.id} job={job} profile={profile}
                  isSaved={savedIds.has(job.id)}
                  onSave={id => setSavedIds(prev => new Set([...prev, id]))} />
              ))
          }
        </div>

        {/* Pagination */}
        {pages > 1 && !minMatch && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 32 }}>
            <button className="btn btn-secondary" disabled={page <= 1} onClick={() => fetchJobs(page - 1)}>← Prev</button>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)', padding: '0 8px' }}>
              {page} / {pages}
            </span>
            <button className="btn btn-secondary" disabled={page >= pages} onClick={() => fetchJobs(page + 1)}>Next →</button>
          </div>
        )}
      </div>
    </div>
  )
}
