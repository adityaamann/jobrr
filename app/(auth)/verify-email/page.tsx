'use client'

import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2, ArrowRight, RotateCcw } from 'lucide-react'
import { useSignUp } from '@clerk/nextjs'

function VerifyForm() {
  const router       = useRouter()
  const searchParams = useSearchParams()
  const email        = searchParams.get('email') || ''

  const { signUp } = useSignUp()
  const [otp, setOtp]             = useState('')
  const [loading, setLoading]     = useState(false)
  const [resending, setResending] = useState(false)

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault()
    if (!signUp) return
    if (otp.trim().length < 4) { toast.error('Enter the full verification code'); return }
    setLoading(true)
    try {
      const { error } = await signUp.verifications.verifyEmailCode({ code: otp.trim() })
      if (error) {
        toast.error((error as any).longMessage || (error as any).message || 'Invalid or expired code')
        return
      }
      if (signUp.status === 'complete') {
        toast.success('Email verified!')
        await signUp.finalize({ navigate: () => { void router.push('/onboarding') } })
      } else {
        toast.error('Verification incomplete — try again')
      }
    } catch {
      toast.error('Verification failed — check the code and try again')
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    if (!signUp) return
    setResending(true)
    try {
      const { error } = await signUp.verifications.sendEmailCode()
      if (error) { toast.error((error as any).message || 'Failed to resend code'); return }
      toast.success('New code sent!')
    } catch {
      toast.error('Failed to resend. Try again.')
    } finally {
      setResending(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg-primary)' }}>

      {/* Left brand panel */}
      <div style={{
        flex: '0 0 420px',
        background: 'linear-gradient(145deg, #0f1729 0%, #1a0a38 50%, #0d1f4a 100%)',
        padding: '60px 48px',
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        position: 'relative', overflow: 'hidden',
      }}>
        <div style={{ position: 'absolute', top: -60, left: -60, width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(110,155,255,0.15) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: 40, right: -40, width: 240, height: 240, borderRadius: '50%', background: 'radial-gradient(circle, rgba(167,139,250,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 64 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: 'linear-gradient(135deg, #6e9bff, #a78bfa)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="18" height="18" viewBox="0 0 16 16" fill="none"><path d="M3 4.5L7.5 8 3 11.5M8 4.5l4.5 3.5L8 11.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
            <span style={{ fontWeight: 700, fontSize: 17, color: '#fff', letterSpacing: '-0.03em' }}>Jobrr</span>
          </div>
          <h2 style={{ fontSize: 28, fontWeight: 700, color: '#fff', lineHeight: 1.25, marginBottom: 16, letterSpacing: '-0.03em' }}>
            One last step.
          </h2>
          <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.50)', lineHeight: 1.7 }}>
            Verify your email to keep your account secure and start your job search.
          </p>
        </div>

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{
            width: 72, height: 72, borderRadius: 20,
            background: 'rgba(110,155,255,0.12)', border: '1.5px solid rgba(110,155,255,0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20,
          }}>
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="rgba(110,155,255,0.9)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="2"/>
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
            </svg>
          </div>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.35)', lineHeight: 1.6 }}>
            Check your spam folder if you don't see it within a minute.
          </p>
        </div>
      </div>

      {/* Right form panel */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <div style={{ width: '100%', maxWidth: 380 }}>
          <div style={{ marginBottom: 36 }}>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.03em', marginBottom: 6 }}>
              Check your email
            </h1>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.6 }}>
              We sent a 6-digit code to{' '}
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{email || 'your email'}</span>
            </p>
          </div>

          <div style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 16, padding: 28, boxShadow: 'var(--shadow-card)' }}>
            <form onSubmit={handleVerify} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>Verification code</label>
                <input
                  className="input-base"
                  type="text" inputMode="numeric" placeholder="000000"
                  value={otp} onChange={e => setOtp(e.target.value.trim())}
                  maxLength={8} required autoFocus
                  style={{ textAlign: 'center', fontSize: 24, fontWeight: 700, letterSpacing: '0.25em', height: 56 }}
                />
              </div>

              <button type="submit" disabled={loading || !signUp} className="btn btn-primary" style={{ height: 42, gap: 8 }}>
                {loading
                  ? <Loader2 style={{ width: 15, height: 15, animation: 'spin 1s linear infinite' }} />
                  : <ArrowRight style={{ width: 15, height: 15 }} />
                }
                {loading ? 'Verifying…' : 'Verify email'}
              </button>
            </form>

            <div style={{ textAlign: 'center', marginTop: 20 }}>
              <button
                onClick={handleResend} disabled={resending || !signUp}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  fontSize: 13, color: 'var(--text-muted)',
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  transition: 'color 150ms ease',
                }}
                onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
                onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
              >
                <RotateCcw style={{ width: 12, height: 12 }} />
                {resending ? 'Sending…' : "Didn't receive it? Resend code"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)' }}>
        <Loader2 style={{ width: 22, height: 22, color: 'var(--accent)', animation: 'spin 1s linear infinite' }} />
      </div>
    }>
      <VerifyForm />
    </Suspense>
  )
}
