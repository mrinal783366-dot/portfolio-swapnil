# Swapnil Biswas — Developer Portfolio & App Studio

Next.js 15 portfolio, application showcase, blog and CMS, deployed on Vercel.

- **Repository:** https://github.com/mrinal783366-dot/portfolio-swapnil
- **Production:** https://portfolioswapnil.vercel.app
- **AI Studio source:** https://ai.studio/apps/08d3a91a-5126-41ee-9a62-f3f745500943

## Run locally

Requires Node.js 20+.

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in the values you need.
3. `npm run dev`

## Database and demo mode

The full application is backed by PostgreSQL (Drizzle ORM). When `SQL_HOST` is
**not** set, the public pages run in **read-only demo mode** and render the
portfolio content from `src/db/demo-data.json`, which is generated from
`src/db/seed.ts`. This keeps the site viewable without a database.

To enable the CMS, admin dashboard, contact form, reviews, newsletter and
analytics, set `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME` and apply
the schema (`npm run db:push` / `drizzle-kit push`) before deploying. Hosted
providers may also require `SQL_PORT` and `SQL_SSL=true`.

Vercel automatically rebuilds and deploys every push to `main`.

## App binaries and downloads

APK/ZIP/exe and other app packages are uploaded from the admin panel into the
Appwrite `media` bucket. The browser uploads large files directly to Appwrite
in 5 MB chunks using a short-lived JWT, so Vercel's serverless request-body
limit does not apply. The current Appwrite plan caps each file at **50 MB**.
For larger binaries, paste a direct download URL (for example a GitHub release
asset) into the admin download-link field instead. Public download buttons use
`/api/downloads/{id}`, which streams Appwrite files with
`Content-Disposition: attachment` so the browser saves the file immediately.

## App icons, covers and media

- **App icon (`apps.logoUrl`)** — a strict 1:1 (4:4) square. Icon uploads from the admin panel are centre-cropped (transparent padding trimmed) and stored as 512×512 WebP. Icons render in square tiles on app cards, the app page header, homepage pipeline cards and admin lists.
- **Cover image (`apps.coverImageUrl`)** — a 16:9 banner, auto-cropped and stored as WebP (max 1600px wide). Covers render on app cards and at the top of the app page. Icon and cover are independent fields: neither falls back to the other, and a missing cover renders a styled placeholder banner instead of stretching the icon.
- **Screenshots & videos (`app_media`)** — managed from the app editor's "Screenshots & Videos" section (image upload up to 25 MB, MP4/WebM up to 50 MB, or direct URLs), reorderable and shown in the app page gallery.
- Large binaries still upload directly to Appwrite in 5 MB chunks via a short-lived JWT; single-chunk files use a plain multipart request.

## Notes

- `next.config.ts` intentionally omits `output: 'standalone'`; Vercel builds
  Next.js for its own serverless runtime.
- `.aistudio/` contains AI Studio internal artifacts and is not committed.
