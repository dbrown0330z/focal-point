import Link from 'next/link'
import { BrandLockup } from '@/components/brand/BrandLockup'

export function Logo({ height = 40 }: { height?: number }) {
  return (
    <Link href="/?ref=app" aria-label="Focal Point home" style={{ display: 'inline-flex', alignItems: 'center' }}>
      <BrandLockup height={height} style="multicolor" surface="light" />
    </Link>
  )
}
