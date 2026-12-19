# Focal Point — Brand Guide

The single reference for how Focal Point looks and sounds. Logo files and favicons live next to this file; the in-app logo component is `components/brand/BrandLockup.tsx`.

> **Status:** v1, December 2026. Items marked **Decision needed** are open: settle them here, then update the files.

---

## 1. Name and wordmark

| Context | Write it as |
|---|---|
| Running text, emails, legal | **Focal Point** (two words, both capitalized) |
| Logo / wordmark only | **Focal.Point**, with the dot in the accent color |
| Never | FocalPoint, focal point, FOCAL POINT, Focal-Point |

- Wordmark typeface: **Space Grotesk SemiBold (600)**, tracking −3.5 at 92 px (≈ −0.04 em).
- In every logo file the wordmark is converted to outlines. It never depends on the font being installed, so it renders the same as an `<img>`, in email and in print.

---

## 2. Logo system

The **aperture ring** is the primary graphic element. It comes in three styles:

| Style | Look | Use it for |
|---|---|---|
| **Multicolor** | Six colored blades, paper center | The default. Marketing, member and club sites, judge portal, login, social, print |
| **Outline** | Ink ring and blades, amber center hex | Admin surfaces (club admin, business admin); quieter placements |
| **Mono** | One color, no fills | Single-color printing, embossing, watermarks, fax/legal |

Each style comes as a **lockup** (mark + wordmark), **mark** only, or **wordmark** only, for light and dark backgrounds.

### Files (`brand/logos/`)

| File pattern | Notes |
|---|---|
| `focal-point-lockup-{style}-on-{light\|dark}.svg/.png` | Primary horizontal logo |
| `focal-point-mark-{style}-on-{light\|dark}.svg/.png` | Aperture only (avatars, app icons, stamps) |
| `focal-point-wordmark-{style}-on-{light\|dark}.svg/.png` | Text only (tight horizontal spaces) |
| `…-mono-black` / `…-mono-white` | One-color versions |

SVG is the master. The PNGs are high-resolution exports (1600 px wide lockups, 1024 px marks) for tools that can't take SVG, such as PowerPoint, Google Slides and email builders.

### Usage rules

- **Clear space:** keep space equal to the center hex's width (≈ 15% of the mark's diameter) clear on all sides.
- **Minimum size:** lockup 24 px tall on screen / 12 mm in print. Mark alone: 16 px (use the favicon files below 32 px; they have heavier lines).
- **Backgrounds:** use `-on-light` on paper/white/light photos and `-on-dark` on ink/dark photos. Never place the multicolor mark on a busy, colorful photo; use mono white instead.
- **Don't:** recolor the blades, rotate or animate the static logo, stretch it, add shadows or outlines, or set the wordmark in another font.
- The **animated iris** on the homepage hero (`components/marketing/ApertureRing.tsx`) is an illustration, not the logo. Animate only that, never the logo itself.

### In code

```tsx
import { BrandLockup, BrandMark } from '@/components/brand/BrandLockup'

<BrandLockup height={40} style="multicolor" surface="light" />
<BrandMark size={32} style="outline" surface="dark" />
```

Older logo code still in use, to be migrated to `BrandLockup`: `components/marketing/Logo.tsx`, `IrisMark.tsx`, `AppFooter`'s inline wordmark (set in Nunito, off-brand), and `public/fp-logo-*.svg` (live text, so it falls back to Arial when shown as an image).

---

## 3. Favicons and app icons (`brand/favicons/`)

| Site | Browser tab icon | Files served from `public/` |
|---|---|---|
| Marketing site | Multicolor | `favicon.ico`, `favicon.svg`, `icon-192.png`, `apple-touch-icon.png` |
| Judge portal | Multicolor | same |
| Member + club public sites | Multicolor | same |
| Login, signup, onboarding | Multicolor | same |
| **Club admin** (incl. setup wizard) | **Outline** | `favicon-admin.ico`, `favicon-admin.svg`, `icon-admin-192.png`, `apple-touch-icon-admin.png` |
| **Business admin** (`/fp-admin`) | **Outline** | same admin set |

Wired through `lib/brand/icons.ts` (`COLOR_ICONS` / `ADMIN_ICONS`) in the matching layouts. Favicons use heavier line weights than the logo so they stay crisp at 16 px. The outline favicon has a paper-filled lens so it reads on dark browser tabs.

---

## 4. Color

### 4a. Logo colors (masters used in `brand/logos`)

| Role | Hex |
|---|---|
| Ink | `#0E0E10` |
| Paper | `#F7F6F2` |
| Amber (outline center hex, wordmark dot) | `#D9933A` |
| Multicolor wordmark dot | `#E58A57` |
| Blades, clockwise from right | `#E5B25C` `#E58A57` `#E26B68` `#C998C9` `#7FA9CF` `#84C5B2` |

### 4b. Marketing site palette (`app/(marketing)/marketing.css`)

| Role | Token | Hex |
|---|---|---|
| Paper (page) | `--paper` | `#F6F1E5` |
| Paper warm / deep | `--paper-warm` / `--paper-deep` | `#FBF6EC` / `#ECE5D2` |
| Ink | `--ink` | `#161412` |
| Muted text | `--muted` | `#6D655B` |
| Amber (primary button) | `--amber` | `#E8B14A` |
| Orange | `--orange` | `#E26A3E` |
| Rose (headline italic) | `--rose` | `#C9436F` |
| Violet | `--violet` | `#7A4DAA` |
| Blue | `--blue` | `#3F7FB8` |
| Teal | `--teal` | `#3FA889` |

### 4c. App palette

The member, admin and judge apps use the neutral, blue-action system in **`design-tokens.md`**: gray ramp, `--action-primary #1A6FC4`, status colors, and the admin cool-gray theme. Brand color appears in the app only through the logo, favicons and small accents.

### ⚠️ Decision needed: one blade palette

The blades currently exist in **three slightly different palettes**:

| Blade | Logo files | Marketing CSS / homepage iris | Old favicons (replaced) |
|---|---|---|---|
| Amber | `#E5B25C` | `#E8B14A` | brighter |
| Orange | `#E58A57` | `#E26A3E` | brighter |
| Rose | `#E26B68` | `#C9436F` | brighter |
| Violet | `#C998C9` | `#7A4DAA` | brighter |
| Blue | `#7FA9CF` | `#3F7FB8` | brighter |
| Teal | `#84C5B2` | `#3FA889` | brighter |

The logo set is softer and pastel. The marketing set is richer and has better contrast for UI use.

**Recommendation:** keep both, but name them. **Logo blades** (pastel) are only for the mark. The **marketing palette** is for UI accents, illustrations and charts. Alternatively, move the logo to the marketing palette for one set everywhere. Either way, record the choice here and regenerate with `brand/tools/generate_logos.py`.

---

## 5. Typography

| Surface | Display | Body | Labels / data | Wordmark |
|---|---|---|---|---|
| Marketing site | Bitter (serif) | DM Sans | DM Mono | Space Grotesk 600 |
| Member app | Lora (serif) | Lora / Nunito | Roboto Mono | Space Grotesk 600 (via logo) |
| Admin apps | Inter | Inter | JetBrains / Roboto Mono | Space Grotesk 600 (via logo) |

**Readability floor:** many members are older. Body copy is at least 16 px on marketing pages and 14 px in dense app tables. Avoid tiny all-caps mono labels for anything people need to read: the current 11–12 px tracked kicker and chip styles are decorative only.

---

## 6. Voice and tone

**Who we're talking to:** volunteers who run camera clubs and members who love photography. Many are retirees, and most are not technical. They're skilled photographers, not software people.

**We sound like:** a friendly, organized club secretary who also knows their way around a camera.

| Do | Don't |
|---|---|
| Plain words: *entries, judges, results, members* | Software words: *workflows, users, instances, dashboards* |
| Short sentences. One idea each. | Stacked clauses and em-dash chains |
| Speak to the job: *"Run your monthly competition in an evening."* | Hype: *"Revolutionize your club!"*, *"reimagined"* |
| Photographer references where natural: *in focus, f-stops, salon* | Puns in every heading |
| Sentence case for headings and buttons | Title Case Everywhere, ALL CAPS |
| Exact numbers: *60-day free trial, up to 75 members* | Vague claims and invented stats |
| Reassure: *No card needed. Cancel anytime.* | Pressure: countdown timers, "only 3 spots left" |

**Words we use consistently**

| Use | Not |
|---|---|
| Log in / Log out | Sign in / Sign out *(the auth forms still say "Sign in"; align them)* |
| Club | Organization, tenant, workspace |
| Members | Users |
| Competition | Contest |
| Entry / image | Submission *(fine in admin screens)* |
| Judge | Reviewer |
| Results | Outcomes, scores page |

---

## 7. Marketing vs app

| | Marketing site | Member / club app | Admin (club + business) |
|---|---|---|---|
| Job | Persuade a club to try it | Help members do a task fast | Help organizers manage the club |
| Background | Warm paper `#F6F1E5` | Neutral surfaces (`design-tokens.md`) | Cool gray `.admin-context` |
| Color | Full blade palette, expressive | Neutral + blue actions; color for status | Navy actions; minimal color |
| Type | Bitter display, large sizes | Lora | Inter |
| Primary button | Amber pill | MUI contained (blue, 8 px radius) | MUI contained (navy, 6 px radius) |
| Logo | Multicolor lockup | Multicolor | Outline |
| Favicon | Multicolor | Multicolor | Outline |
| Motion | The hero iris and gentle reveals | Functional only | Functional only |
| Tone | Warm, a little playful | Clear, encouraging | Precise, calm |

Always honor `prefers-reduced-motion` and keep text contrast at 4.5:1 or higher on every surface.

---

## 8. Folder map

```
brand/
  BRAND.md            ← this guide
  README.md           ← quick index
  logos/              ← lockups, marks, wordmarks (SVG masters + PNG exports)
  favicons/           ← tab / home-screen icons, colour + admin sets
  tools/              ← generate_logos.py (rebuilds logos + BrandLockup.tsx)
```

Planned (not yet created): `templates/slides/`, `templates/email/`, `social/`.
