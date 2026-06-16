'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { Briefcase, Sparkles, FileText, TrendingUp, ArrowRight, Wifi, Globe, GraduationCap, Bot } from 'lucide-react'
import { Skeleton } from '@/components/skeleton'
import { EmptyState } from '@/components/empty-state'
import JobCard from '@/components/job-card'

const STATUS_STYLES: Record<string, string> = {
  saved:      'badge-default',
  applied:    'badge-blue',
  screening:  'badge-amber',
  interview:  'badge-blue',
  offer:      'badge-green',
  rejected:   'badge-red',
}

const STAT_CONFIG = [
  { icon: Briefcase,  label: 'Total jobs',     key: 'total_jobs',     color: '#6e9bff', fmt: (v: number) => v.toLocaleString() },
  { icon: Sparkles,   label: 'Added today',    key: 'new_today',      color: '#a78bfa', fmt: (v: number) => v.toLocaleString() },
  { icon: FileText,   label: 'Applications',   key: 'my_apps',        color: '#34d399', fmt: (v: number) => String(v) },
  { icon: TrendingUp, label: 'Interview rate',  key: 'interview_rate', color: '#fbbf24', fmt: (v: number) => `${v}%` },
]

const QUICK = [
  { label: 'Remote',         href: '/jobs?work_mode=remote',                      icon: Wifi   },
  { label: 'Indian startups', href: '/jobs?market=india&is_startup=true',          icon: Globe  },
  { label: 'Internships',    href: '/jobs?job_type=internship',                   icon: GraduationCap },
  { label: 'AI & ML',        href: '/jobs?q=machine+learning',                    icon: Bot    },
]

function StatCard({ icon: Icon, label, value, color, loading }: any) {
  return (
    <div className="card" style={{ padding: 24 }}>
      {loading ? (
        <>
          <Skeleton height={40} width={40} style={{ borderRadius: 12, marginBottom: 16 }} />
          <Skeleton height={32} width={64} style={{ marginBottom: 8 }} />
          <Skeleton height={13} width={90} />
        </>
      ) : (
        <>
          <div style={{
            width: 44, height: 44, borderRadius: 12, marginBottom: 16,
            background: `${color}18`,
            border: `1.5px solid ${color}30`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Icon style={{ width: 20, height: 20, color }} />
          </div>
          <div style={{ fontSize: 30, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>{value}</div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6 }}>{label}</div>
        </>
      )}
    </div>
  )
}

function SectionHeader({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 3, height: 16, borderRadius: 99, background: 'var(--accent-gradient)' }} />
        <h2 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
          {title}
        </h2>
      </div>
      {href && (
        <Link href={href} style={{
          display: 'flex', alignItems: 'center', gap: 4,
          fontSize: 13, color: 'var(--accent)', textDecoration: 'none', fontWeight: 500,
          opacity: 0.85,
        }}>
          {linkLabel ?? 'View all'} <ArrowRight style={{ width: 13, height: 13 }} />
        </Link>
      )}
    </div>
  )
}

export default function DashboardPage() {
  const [data, setData]       = useState<any>(null)
  const [topJobs, setTopJobs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch('/api/dashboard').then(r => r.json()),
      fetch('/api/jobs?sort=newest').then(r => r.json()),
    ]).then(([dash, jobs]) => {
      setData(dash)
      setTopJobs((jobs.jobs || []).slice(0, 6))
      setLoading(false)
    })
  }, [])

  const { stats, recent_applications: recents, profile } = data ?? {}
  const firstName = profile?.name?.split(' ')[0] ?? ''

  return (
    <div className="page-enter" style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary)', padding: '36px 24px 48px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 36 }}>

        {/* Greeting */}
        <div>
          {loading
            ? <Skeleton height={32} width={260} />
            : <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.03em' }}>
                {firstName ? <>Good to see you, <span style={{ color: 'var(--accent)' }}>{firstName}</span></> : 'Welcome back'}
              </h1>
          }
          <p style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 5 }}>
            Your job search at a glance
          </p>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 14 }}>
          {STAT_CONFIG.map(({ icon, label, key, color, fmt }) => (
            <StatCard
              key={key}
              icon={icon}
              label={label}
              color={color}
              loading={loading}
              value={loading ? '' : fmt(stats?.[key] ?? 0)}
            />
          ))}
        </div>

        {/* Quick filters */}
        <div>
          <SectionHeader title="Quick filters" />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {QUICK.map(({ label, href, icon: Icon }) => (
              <Link key={label} href={href} style={{
                textDecoration: 'none',
                display: 'inline-flex', alignItems: 'center', gap: 7,
                height: 36, padding: '0 14px', borderRadius: 10,
                fontSize: 13, fontWeight: 500,
                border: '1px solid var(--border)',
                color: 'var(--text-secondary)',
                backgroundColor: 'var(--bg-secondary)',
                transition: 'all 150ms ease',
              }}
              onMouseEnter={e => {
                const el = e.currentTarget as HTMLElement
                el.style.borderColor = 'var(--accent)'
                el.style.color = 'var(--accent)'
                el.style.backgroundColor = 'var(--accent-subtle)'
              }}
              onMouseLeave={e => {
                const el = e.currentTarget as HTMLElement
                el.style.borderColor = 'var(--border)'
                el.style.color = 'var(--text-secondary)'
                el.style.backgroundColor = 'var(--bg-secondary)'
              }}
              >
                <Icon style={{ width: 14, height: 14 }} />
                {label}
              </Link>
            ))}
          </div>
        </div>

        {/* Latest jobs */}
        <div>
          <SectionHeader title="Latest jobs" href="/jobs" />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 14 }}>
            {loading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="card" style={{ padding: 20 }}>
                    <Skeleton height={42} width={42} style={{ borderRadius: 12, marginBottom: 12 }} />
                    <Skeleton height={12} width={80} style={{ marginBottom: 8 }} />
                    <Skeleton height={16} width="90%" style={{ marginBottom: 4 }} />
                    <Skeleton height={16} width="60%" />
                  </div>
                ))
              : topJobs.map(job => <JobCard key={job.id} job={job} profile={profile} />)
            }
          </div>
        </div>

        {/* Recent applications */}
        {!loading && recents?.length > 0 && (
          <div>
            <SectionHeader title="Recent applications" href="/tracker" linkLabel="Open tracker" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {recents.map((app: any) => (
                <div key={app.id} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
                  padding: '12px 16px', borderRadius: 12,
                  backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)',
                  transition: 'border-color 150ms ease',
                }}>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{app.title}</p>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{app.company}</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                    <span className={`badge ${STATUS_STYLES[app.status] ?? 'badge-default'}`} style={{ textTransform: 'capitalize' }}>{app.status}</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {formatDistanceToNow(new Date(app.created_at), { addSuffix: true })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {!loading && recents?.length === 0 && (
          <EmptyState
            icon={Briefcase}
            heading="No applications yet"
            subtext="Save jobs from the Jobs page to start tracking your applications"
            action={{ label: 'Browse jobs', onClick: () => window.location.href = '/jobs' }}
          />
        )}

      </div>
    </div>
  )
}
