'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { Loader2, ArrowRight } from 'lucide-react'
import { useSignUp } from '@clerk/nextjs'
import AuthSidebar from '@/components/auth-sidebar'

type OAuthStrategy = 'oauth_google' | 'oauth_github' | 'oauth_linkedin_oidc'

const SOCIAL = [
  {
    strategy: 'oauth_google' as OAuthStrategy,
    label: 'Google',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
      </svg>
    ),
  },
  {
    strategy: 'oauth_github' as OAuthStrategy,
    label: 'GitHub',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.44 9.8 8.21 11.39.6.11.79-.26.79-.58v-2.23c-3.34.73-4.03-1.42-4.03-1.42-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.49 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 3-.4c1.02.005 2.05.138 3 .4 2.28-1.55 3.29-1.23 3.29-1.23.66 1.66.24 2.88.12 3.18.77.84 1.23 1.91 1.23 3.22 0 4.61-2.81 5.63-5.48 5.92.43.37.82 1.1.82 2.22v3.29c0 .32.19.7.8.58C20.57 21.8 24 17.3 24 12c0-6.63-5.37-12-12-12z"/>
      </svg>
    ),
  },
  {
    strategy: 'oauth_linkedin_oidc' as OAuthStrategy,
    label: 'LinkedIn',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="#0A66C2">
        <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM6.78 20.45H3.9V9h2.88v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45C23.2 24 24 23.23 24 22.27V1.73C24 .77 23.2 0 22.22 0z"/>
      </svg>
    ),
  },
]

export default function SignupPage() {
  const router = useRouter()
  const { signUp } = useSignUp()
  const [name, setName]         = useState('')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading]   = useState(false)
  const [oauthLoading, setOauthLoading] = useState<OAuthStrategy | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!signUp) return
    if (password.length < 8) { toast.error('Password must be at least 8 characters'); return }
    setLoading(true)
    try {
      const parts = name.trim().split(' ')
      const { error } = await signUp.password({
        emailAddress: email,
        password,
        firstName: parts[0],
        lastName: parts.slice(1).join(' ') || undefined,
      })
      if (error) {
        toast.error((error as any).longMessage || (error as any).message || 'Failed to create account')
        return
      }
      const { error: codeError } = await signUp.verifications.sendEmailCode()
      if (codeError) {
        toast.error((codeError as any).message || 'Failed to send verification code')
        return
      }
      toast.success('Account created! Check your email for the verification code.')
      router.push(`/verify-email?email=${encodeURIComponent(email)}`)
    } catch {
      toast.error('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  async function handleOAuth(strategy: OAuthStrategy) {
    if (!signUp) return
    setOauthLoading(strategy)
    try {
      const callbackUrl = `${window.location.origin}/sso-callback`
      await signUp.sso({
        strategy,
        redirectUrl: callbackUrl,
        redirectCallbackUrl: callbackUrl,
      })
    } catch {
      toast.error('OAuth sign up failed')
      setOauthLoading(null)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg-primary)' }}>

      <AuthSidebar />

      {/* Right form panel */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <div style={{ width: '100%', maxWidth: 380 }}>
          <div style={{ marginBottom: 36 }}>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.03em', marginBottom: 6 }}>
              Create your account
            </h1>
            <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>Free forever. No credit card required.</p>
          </div>

          <div style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 16, padding: 28, boxShadow: 'var(--shadow-card)' }}>

            {/* Social buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 22 }}>
              {SOCIAL.map(({ strategy, label, icon }) => (
                <button
                  key={strategy}
                  type="button"
                  disabled={!!oauthLoading || !signUp}
                  onClick={() => handleOAuth(strategy)}
                  className="btn btn-secondary"
                  style={{ height: 40, justifyContent: 'center', gap: 10, fontSize: 14 }}
                >
                  {oauthLoading === strategy
                    ? <Loader2 style={{ width: 15, height: 15, animation: 'spin 1s linear infinite' }} />
                    : icon
                  }
                  Continue with {label}
                </button>
              ))}
            </div>

            {/* Divider */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
              <div style={{ flex: 1, height: 1, backgroundColor: 'var(--border)' }} />
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>or</span>
              <div style={{ flex: 1, height: 1, backgroundColor: 'var(--border)' }} />
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>Full name</label>
                <input
                  className="input-base" type="text" placeholder="Your full name"
                  value={name} onChange={e => setName(e.target.value)} required autoFocus
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>Email</label>
                <input
                  className="input-base" type="email" placeholder="you@example.com"
                  value={email} onChange={e => setEmail(e.target.value)} required
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>Password</label>
                <input
                  className="input-base" type="password" placeholder="Min. 8 characters"
                  value={password} onChange={e => setPassword(e.target.value)} required minLength={8}
                />
              </div>

              <button type="submit" disabled={loading || !!oauthLoading || !signUp} className="btn btn-primary" style={{ height: 42, marginTop: 4, gap: 8 }}>
                {loading
                  ? <Loader2 style={{ width: 15, height: 15, animation: 'spin 1s linear infinite' }} />
                  : <ArrowRight style={{ width: 15, height: 15 }} />
                }
                {loading ? 'Creating account…' : 'Create account'}
              </button>
            </form>

            <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)', marginTop: 20 }}>
              Already have an account?{' '}
              <Link href="/login" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
