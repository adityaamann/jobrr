'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { LogOut } from 'lucide-react'
import { useUser, useClerk } from '@clerk/nextjs'
import { useState, useEffect } from 'react'

const NAV_LINKS = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/jobs',      label: 'Jobs'      },
  { href: '/tracker',   label: 'Tracker'   },
  { href: '/profile',   label: 'Profile'   },
]

export default function Navbar() {
  const pathname = usePathname()
  const router   = useRouter()
  const { user, isLoaded } = useUser()
  const { signOut } = useClerk()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const initials = (mounted && isLoaded && user)
    ? ((user.firstName?.[0] ?? '') + (user.lastName?.[0] ?? '')).toUpperCase() || user.emailAddresses[0]?.emailAddress[0]?.toUpperCase() || 'U'
    : 'U'

  async function handleSignOut() {
    try {
      await signOut(() => router.push('/login'))
    } catch {
      toast.error('Sign out failed')
    }
  }

  return (
    <header className="navbar-glass" style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50,
      height: 58,
      display: 'flex', alignItems: 'center',
    }}>
      <div style={{
        maxWidth: 1280, margin: '0 auto', width: '100%',
        padding: '0 24px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>

        {/* Logo */}
        <Link href="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: 9, textDecoration: 'none' }}>
          <div style={{
            width: 30, height: 30, borderRadius: 9,
            background: 'var(--accent-gradient)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
            boxShadow: '0 2px 8px rgba(37,99,235,0.35)',
          }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3 4.5L7.5 8 3 11.5M8 4.5l4.5 3.5L8 11.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span style={{
            fontWeight: 700, fontSize: 15, letterSpacing: '-0.03em',
            color: 'var(--text-primary)',
          }}>
            Jobrr
          </span>
        </Link>

        {/* Nav links */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {NAV_LINKS.map(({ href, label }) => {
            const active = pathname.startsWith(href)
            return (
              <Link
                key={href}
                href={href}
                style={{
                  padding: '6px 12px',
                  fontSize: 14,
                  fontWeight: active ? 600 : 400,
                  color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                  textDecoration: 'none',
                  borderRadius: 8,
                  backgroundColor: active ? 'var(--bg-tertiary)' : 'transparent',
                  border: `1px solid ${active ? 'var(--border)' : 'transparent'}`,
                  transition: 'all 150ms ease',
                }}
                onMouseEnter={e => {
                  if (!active) {
                    (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'
                    ;(e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-tertiary)'
                  }
                }}
                onMouseLeave={e => {
                  if (!active) {
                    (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'
                    ;(e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'
                  }
                }}
              >
                {label}
              </Link>
            )
          })}
        </nav>

        {/* Right side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            onClick={handleSignOut}
            className="btn btn-ghost"
            title="Sign out"
            style={{ padding: '0 8px', height: 34, width: 34, borderRadius: 9 }}
          >
            <LogOut style={{ width: 15, height: 15 }} />
          </button>
          <div style={{
            width: 32, height: 32, borderRadius: 10,
            background: 'var(--accent-gradient)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 12, fontWeight: 700, color: '#fff',
            letterSpacing: '-0.02em',
            boxShadow: '0 2px 8px rgba(37,99,235,0.25)',
          }}>
            {initials}
          </div>
        </div>

      </div>
    </header>
  )
}
