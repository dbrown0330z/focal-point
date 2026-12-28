// Club logo helpers. The processed logo's shape and background type are encoded in its
// filename (logo-{w}x{h}-{kind}-{ts}.png) so no database column is needed.
//   kind: t = transparent, light/colourful art   d = transparent, dark art   o = opaque background

export type LogoKind = 't' | 'd' | 'o'
export interface LogoInfo { width: number; height: number; kind: LogoKind }

export function parseLogoUrl(url: string | null | undefined): LogoInfo {
  const m = url?.match(/logo-(\d+)x(\d+)-([tdo])-\d+\.png/)
  if (!m) return { width: 1, height: 1, kind: 'o' } // legacy upload: treat as opaque, square-ish
  return { width: Number(m[1]), height: Number(m[2]), kind: m[3] as LogoKind }
}
