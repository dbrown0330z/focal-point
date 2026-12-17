import CustomContentNote from './CustomContentNote'
import type { ContentNote } from '@/lib/homepage/types'

export type NoteRef = {
  title:       string
  description: string | null
  href:        string
  thumbUrl:    string | null
  isVideo:     boolean
  fileLabel:   string
}

export const PREVIEW_LINES = 4

/** Card for a resource or club document placed in a content block. Thumbnail is scaled to fit, not cropped. */
export function RefCard({ r, preview = false }: { r: NoteRef; preview?: boolean }) {
  const Tag = preview ? 'div' : 'a'
  const linkProps = preview ? {} : { href: r.href, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${r.title} (opens in new tab)` }
  return (
    <Tag
      {...linkProps}
      className="rounded-lg p-4 flex flex-col"
      style={{ background: 'var(--surface-1)', textDecoration: 'none' }}
    >
      {r.title && (
        <h3 style={{ fontFamily: 'var(--font-lora, Georgia, serif)', fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 10, lineHeight: 1.3, letterSpacing: '-0.01em' }}>
          {r.title}
        </h3>
      )}
      <div style={{ aspectRatio: r.isVideo ? '16 / 9' : '4 / 3', overflow: 'hidden', position: 'relative', borderRadius: 4, background: 'var(--surface-0)' }}>
        {r.thumbUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={r.thumbUrl} alt="" style={{ width: '100%', height: '100%', objectFit: r.isVideo ? 'cover' : 'contain', display: 'block' }} />
        ) : (
          <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 700, color: 'var(--text-tertiary)' }}>
            {r.fileLabel}
          </div>
        )}
        {r.isVideo && (
          <span aria-hidden style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(0,0,0,0.6)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>▶</span>
          </span>
        )}
      </div>
      {r.description && (
        <p style={{ marginTop: 8, marginBottom: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5, display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2, overflow: 'hidden' }}>
          {r.description}
        </p>
      )}
      <span style={{ marginTop: 10, fontSize: 13, fontWeight: 500, color: 'var(--action-primary)' }}>
        {r.isVideo ? 'Watch →' : 'Open →'}
      </span>
    </Tag>
  )
}

/**
 * The member-facing grid for a custom content block. Used by the homepage and by the admin live preview.
 * Only the first `columns` blocks show; empty blocks and unavailable references are skipped.
 */
export default function CustomContentGrid({ notes: all, columns: cols, refs, preview = false }: {
  notes: ContentNote[]; columns: number; refs: Record<string, NoteRef>; preview?: boolean
}) {
  const columns = Math.min(4, Math.max(1, cols ?? 3))
  const notes = all.slice(0, columns).filter(n =>
    n.kind === 'resource' || n.kind === 'document' ? !!refs[`${n.kind}:${n.refId}`] : n.kind !== 'empty')
  const count = notes.length
  const gridCols = count >= 4 ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                 : count === 3 ? 'grid-cols-1 sm:grid-cols-3'
                 : count === 2 ? 'grid-cols-1 sm:grid-cols-2'
                 : 'grid-cols-1'
  const display: ContentNote[] = count > 0 ? notes : [{ id: 'placeholder-0', heading: '', body: '' }]
  return (
    <div className={`grid gap-4 ${gridCols}`}>
      {display.map(note => {
        const ref = note.kind === 'resource' || note.kind === 'document' ? refs[`${note.kind}:${note.refId}`] : undefined
        return ref
          ? <RefCard key={note.id} r={ref} preview={preview} />
          : <CustomContentNote key={note.id} heading={note.heading} body={note.body} previewLines={PREVIEW_LINES} />
      })}
    </div>
  )
}
