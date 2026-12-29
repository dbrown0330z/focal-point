// Settings for the results slideshow shown on the night. Stored per club in club_settings.slideshow_settings.

export type SlideshowSettings = {
  title:    boolean   // image title
  maker:    boolean   // member's name
  score:    boolean   // final score
  award:    boolean   // award / placing
  category: boolean   // category name (also shows a heading slide at the start of each category)
  order:    'lowest_first' | 'highest_first'   // within each category: build up to the winner, or start with it
}

export const DEFAULT_SLIDESHOW_SETTINGS: SlideshowSettings = {
  title: true, maker: true, score: true, award: true, category: true, order: 'lowest_first',
}

export function parseSlideshowSettings(raw: unknown): SlideshowSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const pick = (k: 'title' | 'maker' | 'score' | 'award' | 'category') => (typeof r[k] === 'boolean' ? (r[k] as boolean) : DEFAULT_SLIDESHOW_SETTINGS[k])
  const order = r.order === 'highest_first' ? 'highest_first' : r.order === 'lowest_first' ? 'lowest_first' : DEFAULT_SLIDESHOW_SETTINGS.order
  return { title: pick('title'), maker: pick('maker'), score: pick('score'), award: pick('award'), category: pick('category'), order }
}

export type Slide =
  | { kind: 'category'; category: string }
  | { kind: 'image'; url: string; title: string; maker: string; score: number | null; award: string; category: string }
