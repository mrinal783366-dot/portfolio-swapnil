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

## Notes

- `next.config.ts` intentionally omits `output: 'standalone'`; Vercel builds
  Next.js for its own serverless runtime.
- `.aistudio/` contains AI Studio internal artifacts and is not committed.
