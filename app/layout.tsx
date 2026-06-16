import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import { Toaster } from 'sonner'
import { ClerkProvider } from '@clerk/nextjs'
import { Providers } from '@/components/providers'
import './globals.css'

export const metadata: Metadata = {
  title: 'Jobrr — Job & Internship Tracker',
  description: 'Aggregate jobs from top sources, track applications, get hired.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html
        lang="en"
        className={`${GeistSans.variable} ${GeistMono.variable}`}
        suppressHydrationWarning
      >
        <body style={{ fontFamily: 'var(--font-geist-sans), -apple-system, sans-serif' }} suppressHydrationWarning>
          <Providers>
            {children}
            <Toaster
              theme="system"
              position="bottom-right"
              richColors
              toastOptions={{
                style: {
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                },
              }}
            />
          </Providers>
        </body>
      </html>
    </ClerkProvider>
  )
}
