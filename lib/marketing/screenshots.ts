/**
 * Product screenshots for the marketing Features page.
 *
 * Each slot replaces the drawn mock-up in its feature block. To add one:
 * save the image in public/marketing/screenshots/ using the filename below,
 * then set `ready: true`. Slots that are not ready keep the drawn mock-up.
 * See public/marketing/screenshots/README.md.
 */
export type ScreenshotSlot = {
  file: string      // filename inside public/marketing/screenshots/
  alt: string
  title: string     // shown in the window bar above the image
  width: number     // pixel size of the saved image
  height: number
  ready: boolean
}

export const SCREENSHOTS = {
  // Features page, block 1: Competition Management
  results: { file: 'results.jpg', alt: 'Competition results overview with score distribution', title: 'Competition results', width: 1600, height: 1273, ready: true },
  // Features page, block 2: Judge Portal
  judging: { file: 'judging.jpg', alt: 'Judge scoring a single image', title: 'Judge Portal', width: 1600, height: 1015, ready: true },
  // Features page, block 3: Image Galleries
  library: { file: 'library.jpg', alt: 'A member\'s image library', title: 'Image library', width: 1600, height: 1000, ready: false },
} satisfies Record<string, ScreenshotSlot>

export type ScreenshotKey = keyof typeof SCREENSHOTS
