'use client'

import { usePathname, useSearchParams } from 'next/navigation'

// Line under the logo on the shared auth pages.
export function AuthTagline() {
  const pathname = usePathname()
  const params = useSearchParams()

  let text = 'Your camera club, online.'
  if (pathname === '/login') {
    text = params.get('fp') ? 'Log in to Focal Point admin' : 'Log in to your club'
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
