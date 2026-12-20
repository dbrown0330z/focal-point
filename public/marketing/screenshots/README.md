# Marketing screenshots (Features page)

1. Take a screenshot in the real app (about 1600 px wide, no personal data).
2. Save it here with the filename listed in `lib/marketing/screenshots.ts` (results.jpg, judging.jpg, library.jpg).
3. In that file, set the slot to `ready: true` and make `width`/`height` match the image.
4. Deploy. The Features page swaps the drawn mock-up for your screenshot.

A slot that is not ready keeps the drawn mock-up.
