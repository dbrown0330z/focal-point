import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import { DM_Sans, DM_Mono } from 'next/font/google'
import { Nav } from '@/components/marketing/Nav'
import { Footer } from '@/components/marketing/Footer'
import './marketing.css'

export const metadata: Metadata = {
  title: 'Focal Point - Camera club management, made simple',
}

const dmSans = DM_Sans({
  subsets:  ['latin'],
  variable: '--font-dm-sans',
  display:  'swap',
})
const dmMono = DM_Mono({
  subsets:  ['latin'],
  weight:   '400',
  variable: '--font-dm-mono',
  display:  'swap',
})

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className={`marketing-root ${dmSans.variable} ${dmMono.variable}`}
    >
      <Nav />
      <main>{children}</main>
      <Footer />
    </div>
  )
}
