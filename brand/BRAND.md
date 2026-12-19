# Focal Point — Brand Guide

The single reference for how Focal Point looks and sounds. Logo files and favicons live next to this file; the in-app logo component is `components/brand/BrandLockup.tsx`.

> **Status:** v1.2, December 2026. Name, palette, tagline, fonts, action color and wording are settled. Two marketing-only font choices remain open (§5).

---

## 1. Name, wordmark and tagline

| Context | Write it as |
|---|---|
| Running text, emails, legal | **Focal Point** (final name: two words, both capitalized) |
| Logo / wordmark only | **Focal.Point**, with the dot in orange `#E26A3E` |
| Never | FocalPoint, focal point, FOCAL POINT, Focal-Point |

| Line | Use |
|---|---|
| **Bring your whole club *into focus.*** | Main tagline: homepage hero, ads, social, slides. "into focus." is set in orange `#E26A3E` italic |
| **Your camera club. Online.** | Plain descriptor: under the logo on login/signup, search results, link previews, email footers |

- Wordmark typeface: **Space Grotesk SemiBold (600)**, converted to outlines in every logo file and in `BrandLockup`. It is never loaded as a web font.

---

## 2. Logo system

The **aperture ring** is the primary graphic element.

| Style | Look | Use it for |
|---|---|---|
| **Multicolor** | Six colored blades, paper center | **Marketing site, member and club sites, judge portal, login/signup**, social, print |
| **Mono (black & white)** | One color, no fills | **Club admin footer, setup wizard, business admin** (`/fp-admin`); single-color print, watermarks. The club admin sidebar shows the club's own name instead of the logo |
| Outline (amber center) | Ink ring and blades, amber hex | Kept in the files for special uses; not used in the product |

Each style comes as a **lockup** (mark + wordmark), **mark** only, or **wordmark** only, for light and dark backgrounds.

### Files (`brand/logos/`)

| File pattern | Notes |
|---|---|
| `focal-point-lockup-{style}-on-{light\|dark}.svg/.png` | Primary horizontal logo |
| `focal-point-mark-{style}-on-{light\|dark}.svg/.png` | Aperture only (avatars, app icons, stamps) |
| `focal-point-wordmark-{style}-on-{light\|dark}.svg/.png` | Text only (tight horizontal spaces) |
| `…-mono-black` / `…-mono-white` | Black & white versions |

SVG is the master. The PNGs are high-resolution exports (1600 px wide lockups, 1024 px marks) for PowerPoint, Google Slides, email builders and other tools that can't take SVG.

### Usage rules

- **Clear space:** keep space equal to the center hex's width (≈ 15% of the mark's diameter) clear on all sides.
- **Minimum size:** lockup 24 px tall on screen / 12 mm in print. Mark alone: 16 px (use the favicon files below 32 px; they have heavier lines).
- **Backgrounds:** use `-on-light` on paper/white/light photos and `-on-dark` on ink/dark photos. On busy, colorful photos use mono white.
- **Don't:** recolor the blades, rotate or animate the static logo, stretch it, add shadows or outlines, or set the wordmark in another font.
- The **animated iris** on the homepage hero (`components/marketing/ApertureRing.tsx`) is an illustration, not the logo. Animate only that, never the logo itself.

### In code

```tsx
import { BrandLockup, BrandMark } from '@/components/brand/BrandLockup'

<BrandLockup height={40} style="multicolor" surface="light" />   // marketing, member, judge
<BrandLockup height={24} style="mono" surface="dark" />          // admin sidebars
<BrandLockup height={26} style="multicolor" surface="auto" />    // follows light/dark mode
<BrandMark size={320} style="multicolor" surface="dark" title="" /> // decorative
```

Never hand-draw the aperture or type out the wordmark. Always use these components or the files.

---

## 3. Favicons and app icons (`brand/favicons/`)

| Site | Browser tab icon | Files served from `public/` |
|---|---|---|
| Marketing site | Multicolor | `favicon.ico`, `favicon.svg`, `icon-192.png`, `apple-touch-icon.png` |
| Judge portal | Multicolor | same |
| Member + club public sites | Multicolor | same |
| Login, signup, onboarding | Multicolor | same |
| **Club admin** (incl. setup wizard) | **Black & white** | `favicon-admin.ico`, `favicon-admin.svg`, `icon-admin-192.png`, `apple-touch-icon-admin.png` |
| **Business admin** (`/fp-admin`) | **Black & white** | same admin set |

Wired through `lib/brand/icons.ts` (`COLOR_ICONS` / `ADMIN_ICONS`) in the matching layouts. Favicons use heavier lines than the logo so they stay crisp at 16 px.

---

## 4. Color

### One blade palette everywhere

The same six colors are used in the logo, the homepage iris, marketing UI accents, illustrations and charts.

| Blade | Token | Hex |
|---|---|---|
| Amber | `--amber` | `#E8B14A` |
| Orange | `--orange` | `#E26A3E` |
| Rose | `--rose` | `#C9436F` |
| Violet | `--violet` | `#7A4DAA` |
| Blue | `--blue` | `#3F7FB8` |
| Teal | `--teal` | `#3FA889` |

| Neutral | Token | Hex |
|---|---|---|
| Ink (logo strokes, marketing text) | `--ink` | `#161412` |
| Paper (logo center, marketing page) | `--paper` | `#F6F1E5` |
| Paper warm / deep | `--paper-warm` / `--paper-deep` | `#FBF6EC` / `#ECE5D2` |
| Muted text | `--muted` | `#6D655B` |

### Action color

| Surface | Primary button / link |
|---|---|
| **Everywhere**: marketing site, member app, judge portal, club admin, business admin | **Blue `#1A6FC4`** (`--action-primary`), white text, hover `#155AA3` |

On the marketing site buttons keep their pill shape; in the apps they use the 8 px (6 px admin) radius. Amber is an accent (badges, dots, the logo), never a button.

App neutrals, status colors and the admin cool-gray surfaces are in **`design-tokens.md`**. In the apps, brand color comes through the logo, empty-state illustrations and category colors; the blades are not used for buttons.

---

## 5. Typography

| Role | Font | Where |
|---|---|---|
| Serif headings / display | **Lora** | Everywhere: marketing headlines, member, judge and admin headings |
| Body, UI, buttons | **Nunito** | Member app, judge portal, **admin** |
| Codes, IDs, tabular figures | **Roboto Mono** | Apps |
| Wordmark | Space Grotesk 600 | Logo only (outlined, never loaded) |

**Open, marketing site only:** body text is still **DM Sans** and small labels/prices are **DM Mono**. Recommended: DM Sans → Nunito, and DM Mono → Roboto Mono or plain Nunito, so the whole product runs on Lora + Nunito.

**Readability floor:** anything people need to read is **14 px or larger**. That covers form labels, prices, captions, chips, footers and kickers. Smaller sizes are only for decorative text and inside illustrations such as the mock app screens on the Features page.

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
| **Log in / Log out** | Sign in / Sign out |
| Club | Organization, tenant, workspace |
| Members | Users |
| Competition | Contest |
| Entry / image | Submission *(fine in admin screens)* |
| Judge | Reviewer |
| Results | Outcomes, scores page |

---

## 7. Marketing vs app

| | Marketing site | Member / club app + judge | Admin (club + business) |
|---|---|---|---|
| Job | Persuade a club to try it | Help members and judges do a task fast | Help organizers manage the club |
| Background | Warm paper `#F6F1E5` | Neutral surfaces, light and dark mode | Cool gray `.admin-context`, navy sidebar |
| Color | Full blade palette, expressive | Neutral + blue actions; color for status | Neutral + blue actions; minimal color |
| Type | Lora headlines, DM Sans body *(open)* | Lora + Nunito | Lora + Nunito |
| Primary button | Blue pill | Blue, 8 px radius | Blue, 6 px radius |
| Logo | Multicolor | Multicolor | Black & white |
| Favicon | Multicolor | Multicolor | Black & white |
| Motion | The hero iris and gentle reveals | Functional only | Functional only |
| Tone | Warm, a little playful | Clear, encouraging | Precise, calm |

Always honor `prefers-reduced-motion` and keep text contrast at 4.5:1 or higher on every surface.

---

## 8. Folder map and regenerating

```
brand/
  BRAND.md            ← this guide
  README.md           ← quick index
  logos/              ← lockups, marks, wordmarks (SVG masters + PNG exports)
  favicons/           ← tab / home-screen icons: colour + admin (black & white) sets
  tools/
    generate_logos.py    ← rebuilds brand/logos + components/brand/BrandLockup.tsx
    generate_favicons.py ← rebuilds brand/favicons and copies them into public/
```

To change a brand color, edit the constants at the top of `generate_logos.py`, run it, then run `generate_favicons.py`. Both scripts' headers list what they need installed.

Planned (not yet created): `templates/slides/`, `templates/email/`, `social/`.
