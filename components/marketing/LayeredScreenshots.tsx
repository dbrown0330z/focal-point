import Image from 'next/image'

/**
 * Two product screenshots layered for the Features page: the member library sits
 * behind, and the competition set-up screen is offset lower and to the right.
 */
export function LayeredScreenshots() {
  const shadow = '0 18px 40px rgba(20,30,40,0.22), 0 2px 8px rgba(20,30,40,0.12)'
  return (
    <div style={{ position: 'relative', width: '100%', aspectRatio: '1 / 0.84' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: '80%', borderRadius: 12, overflow: 'hidden', boxShadow: shadow, border: '1px solid var(--rule)' }}>
        <Image src="/marketing/screenshots/library-layer.jpg" alt="A member's image library with Submit links under each photo"
          width={1400} height={849} style={{ display: 'block', width: '100%', height: 'auto' }} />
      </div>
      <div style={{ position: 'absolute', right: 0, bottom: 0, width: '62%', borderRadius: 12, overflow: 'hidden', boxShadow: shadow, border: '1px solid var(--rule)' }}>
        <Image src="/marketing/screenshots/competition-config-layer.jpg" alt="New competition set-up: categories, entry limits and image rules"
          width={1200} height={1017} style={{ display: 'block', width: '100%', height: 'auto' }} />
      </div>
    </div>
  )
}
