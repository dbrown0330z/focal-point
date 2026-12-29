// Settings for the results slideshow shown on the night. Stored per club in club_settings.slideshow_settings.

export type SlideshowSettings = {
  title:    boolean   // image title
  maker:    boolean   // member's name
  score:    boolean   // final score
  award:    boolean   // award / placing
  category: boolean   // category name (also shows a heading slide at the start of each category)
}

export const DEFAULT_SLIDESHOW_SETTINGS: SlideshowSettings = {
  title: true, maker: true, score: true, award: true, category: true,
}

export function parseSlideshowSettings(raw: unknown): SlideshowSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const pick = (k: keyof SlideshowSettings) => (typeof r[k] === 'boolean' ? (r[k] as boolean) : DEFAULT_SLIDESHOW_SETTINGS[k])
  return { title: pick('title'), maker: pick('maker'), score: pick('score'), award: pick('award'), category: pick('category') }
}

export type Slide =
  | { kind: 'category'; category: string }
  | { kind: 'image'; url: string; title: string; maker: string; score: number | null; award: string; category: string }
