# Marketing screenshots

1. Take a screenshot of the page in the real app (browser window about 1600 x 1000, no personal data or real member names).
2. Save it here as PNG or JPG with exactly the filename listed in `lib/marketing/screenshots.ts` (e.g. `competition-submit.png`).
3. In that file, change that slot's `ready: false` to `ready: true`.
4. Commit and deploy. The "See it in action" section appears on the homepage once at least one slot is ready.

To add a new slot, add a line to `SCREENSHOTS`. To use a different extension, change `file`.
