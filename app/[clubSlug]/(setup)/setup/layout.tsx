import type { Metadata } from 'next'
import { ADMIN_ICONS } from '@/lib/brand/icons'
import { BrandLockup } from '@/components/brand/BrandLockup'

export const metadata: Metadata = { title: 'Club Setup — Focal Point', icons: ADMIN_ICONS }

export default function SetupLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6">
      <div className="mb-8 text-center">
        {/* Focal Point wordmark */}
        <div className="flex items-center justify-center mb-2">
          <BrandLockup height={36} style="mono" surface="light" />
        </div>
        <p className="text-sm text-gray-500">Club Setup</p>
      </div>
      {children}
    </div>
  )
}
