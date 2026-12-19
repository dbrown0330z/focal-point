import { Suspense } from 'react'
import Link from 'next/link'
import { AppFooter } from '@/components/layout/AppFooter'
import { BrandLockup } from '@/components/brand/BrandLockup'
import { AuthTagline } from './AuthTagline'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex min-h-screen flex-col"
      style={{ background: '#141414' }}
    >
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link href="/?ref=app" aria-label="Focal Point home" style={{ display: 'inline-flex' }}>
            <BrandLockup height={48} style="multicolor" surface="dark" />
          </Link>
          <Suspense fallback={<div style={{ height: 44 }} />}>
            <AuthTagline />
          </Suspense>
        </div>

        <div
          className="w-full max-w-sm rounded-xl p-8"
          style={{
            background: '#1E1E1E',
            border: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          {children}
        </div>
      </div>

      <AppFooter variant="auth" />
    </div>
  )
}
