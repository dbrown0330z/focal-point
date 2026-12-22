import type { ReactNode } from 'react'

/**
 * Logo for each payment method. PayPal, Venmo, Cash App and Zelle use the supplied logos;
 * the rest fall back to a simple brand-coloured tile.
 */
const MARKS: Record<string, { bg: string; fg: string; text: ReactNode }> = {
  'paypal-link': { bg: '#E8F1FB', fg: '#003087', text: 'P' },
  venmo:         { bg: '#E6F4FD', fg: '#008CFF', text: 'V' },
  cashapp:       { bg: '#E6F8EC', fg: '#00A83E', text: '$' },
  zelle:         { bg: '#F1E8FA', fg: '#6D1ED4', text: 'Z' },
  etransfer:     { bg: '#FFF1E0', fg: '#C25A00', text: 'e' },
  card:          { bg: '#EEF0FF', fg: '#4B3FD1', text: 'S' },
}

const LOGOS: Record<string, string> = {
  'paypal-link': '/payment-logos/paypal.png',
  venmo:         '/payment-logos/venmo.png',
  cashapp:       '/payment-logos/cashapp.png',
  zelle:         '/payment-logos/zelle.png',
}

export default function PaymentMethodMark({ method, size = 36 }: { method: string; size?: number }) {
  const logo = LOGOS[method]
  if (logo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logo} alt="" aria-hidden="true" width={size} height={size}
        style={{ width: size, height: size, borderRadius: method === 'paypal-link' ? 0 : 8, flexShrink: 0, objectFit: 'contain', display: 'block' }}
      />
    )
  }
  const m = MARKS[method]
  if (!m) return null
  return (
    <span
      aria-hidden="true"
      style={{
        width: size, height: size, borderRadius: 8, flexShrink: 0,
        background: m.bg, color: m.fg, display: 'inline-flex',
        alignItems: 'center', justifyContent: 'center',
        fontWeight: 800, fontSize: Math.round(size * 0.5), fontFamily: 'var(--font-nunito), sans-serif',
      }}
    >
      {m.text}
    </span>
  )
}
