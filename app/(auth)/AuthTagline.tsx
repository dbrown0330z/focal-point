'use client'

import { usePathname, useSearchParams } from 'next/navigation'

// Line under the logo on the shared auth pages.
export function AuthTagline() {
  const pathname = usePathname()
  const params = useSearchParams()

  let text = 'Your camera club. Online.'
  if (pathname === '/login' && params.get('fp')) {
    text = 'Log in to Focal Point admin'
  }

  return (
    <p style={{
      margin: '18px 0 0',
      fontSize: '17px',
      color: '#C9C4BA',
      fontFamily: 'var(--font-lora, Lora, Georgia, serif)',
    }}>
      {text}
    </p>
  )
}
