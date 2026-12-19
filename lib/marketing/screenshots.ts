/**
 * Product screenshots for the marketing site.
 *
 * To add one: save the image in public/marketing/screenshots/ using the
 * filename below, then change `ready` to true. Slots that are not ready are
 * hidden from visitors (they show as a dashed placeholder in dev only).
 * See public/marketing/screenshots/README.md.
 */
export type ScreenshotSlot = {
  file: string      // filename inside public/marketing/screenshots/
  alt: string       // describes the image for screen readers
  caption: string
  width: number     // pixel size of the image you save
  height: number
  ready: boolean
}

export const SCREENSHOTS: ScreenshotSlot[] = [
  { file: 'competition-submit.png', alt: 'Member choosing images to enter in a competition', caption: 'Enter a competition in a few clicks', width: 1600, height: 1000, ready: false },
  { file: 'judging.png',            alt: 'Judge scoring images in the judging view',          caption: 'Judges score from a link, no account needed', width: 1600, height: 1000, ready: false },
  { file: 'results.png',            alt: 'Competition results page',                           caption: 'Results ready the moment judging ends',       width: 1600, height: 1000, ready: false },
]
