import { BrandLockup } from '@/components/brand/BrandLockup'

export default function HelpOuterLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen" style={{ background: 'var(--surface-0)', color: 'var(--text-primary)' }}>
      <header
        className="border-b px-6 py-4"
        style={{ borderColor: 'var(--border-subtle)', background: 'var(--surface-2)' }}
      >
        <BrandLockup height={30} style="multicolor" surface="auto" />
        <p className="mt-1 text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
          Help &amp; Support
        </p>
      </header>
      {children}
    </div>
  )
}
