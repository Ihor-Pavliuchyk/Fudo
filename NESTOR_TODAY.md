# Nestor — today's homepage work

## Implemented in this revision
- Extracted the homepage review section into a dedicated `components/home/reviews.tsx` client component.
- Added interactive 1–5 star rating selection, required name and review validation, a 500-character limit, and accessible form labels/status announcements.
- Added local browser persistence for submitted demo reviews (`localStorage`, key `fudo-home-reviews-v1`).
- Kept seeded testimonials explicitly labelled as demo examples and clearly disclosed that submitted reviews are local to this browser and are not sent to a server.
- Added responsive styling for the review form and rating selector.
- Updated homepage integration and regression tests to validate the extracted review section.

## Test results
Run from the project root:

```powershell
node --experimental-strip-types --test tests/*.test.mjs
```

Result in this environment: **17 tests passed, 0 failed**.

## Important limitations
- Reviews are stored locally in the browser, not in PostgreSQL and not shared between users.
- Homepage deals and store information remain explicitly marked as demo data unless a real data/API integration is added.
- `npm install` timed out in the build environment, so a full Next.js build/typecheck could not be verified here. Install dependencies locally and run `npm.cmd run typecheck` and `npm.cmd run build` before presenting a production-ready claim.
