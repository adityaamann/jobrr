import { Check } from 'lucide-react'

const PERKS = [
  'Match score against every job instantly',
  'Kanban board to track all applications',
  '2,400+ new jobs indexed every day',
  'India + global jobs in one place',
]

export default function AuthSidebar() {
  return (
    <div style={{
      flex: '0 0 420px',
      background: 'linear-gradient(145deg, #0f1729 0%, #1a0a38 50%, #0d1f4a 100%)',
      padding: '60px 48px',
      display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      position: 'relative', overflow: 'hidden',
    }}>
      {/* Glow blobs */}
      <div style={{ position: 'absolute', top: -60, left: -60, width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(110,155,255,0.15) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: 40, right: -40, width: 240, height: 240, borderRadius: '50%', background: 'radial-gradient(circle, rgba(167,139,250,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />

      {/* Top: logo + headline */}
      <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 64 }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: 'linear-gradient(135deg, #6e9bff, #a78bfa)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
              <path d="M3 4.5L7.5 8 3 11.5M8 4.5l4.5 3.5L8 11.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span style={{ fontWeight: 700, fontSize: 17, color: '#fff', letterSpacing: '-0.03em' }}>Jobrr</span>
        </div>
        <h2 style={{ fontSize: 28, fontWeight: 700, color: '#fff', lineHeight: 1.25, marginBottom: 16, letterSpacing: '-0.03em' }}>
          Land your next role<br />faster.
        </h2>
        <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.50)', lineHeight: 1.7 }}>
          Everything you need to run a focused, organized job search — all in one place.
        </p>
      </div>

      {/* Bottom: perks */}
      <div style={{ position: 'relative', zIndex: 1 }}>
        {PERKS.map(perk => (
          <div key={perk} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 14 }}>
            <div style={{
              width: 18, height: 18, borderRadius: '50%', flexShrink: 0, marginTop: 1,
              background: 'rgba(110,155,255,0.15)', border: '1px solid rgba(110,155,255,0.30)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Check style={{ width: 10, height: 10, color: '#6e9bff' }} />
            </div>
            <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.55)', lineHeight: 1.5 }}>{perk}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
