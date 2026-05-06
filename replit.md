# Prince Rainwear — Workspace

## Overview

pnpm workspace monorepo using TypeScript. E-commerce storefront for Prince Rainwear raincoats and accessories.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/storefront), Tailwind CSS, shadcn/ui
- **Backend**: Express 5 + MongoDB/Mongoose (artifacts/api-server)
- **Validation**: Zod
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild

## Project Structure

```
artifacts/
  storefront/     — React + Vite frontend (port 5000 in dev)
  api-server/     — Express 5 + Mongoose backend (port 8080 in dev)
  mockup-sandbox/ — UI mockup sandbox
lib/
  api-zod/        — Zod schemas from OpenAPI spec
  api-client-react/ — React Query hooks generated from OpenAPI spec
  api-spec/       — OpenAPI YAML + Orval config
  db/             — Drizzle ORM schema (PostgreSQL)
backend/          — Legacy JS backend (not actively used)
frontend/         — Legacy JS frontend fragments (not actively used)
```

## Key Commands

- `PORT=5000 BASE_PATH=/ pnpm --filter @workspace/storefront run dev` — run storefront (workflow)
- `pnpm --filter @workspace/api-server run dev` — run API server (requires MongoDB + env vars)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas

## Environment Variables Required

### Frontend (Storefront)
- `PORT` = 5000
- `BASE_PATH` = /

### Backend (API Server) — needs secrets set before running
- `PORT` = 8080
- `MONGODB_URI` — MongoDB Atlas connection string
- `JWT_SECRET` — long random string for JWT signing
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — image hosting
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` — payment gateway (India)
- `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM` — Gmail SMTP

## Workflow

The main workflow ("Start application") runs the storefront on port 5000:
```
PORT=5000 BASE_PATH=/ pnpm --filter @workspace/storefront run dev
```

## Product

- Full e-commerce storefront: product listing/detail, cart, checkout, order confirmation
- Admin panel: dashboard, products, orders, customers, influencers, **Website Editor** (no-code home page editing)
- Influencer portal with referral links and performance tracking
- Homepage settings stored in MongoDB (`HomepageSettings` singleton) — seeded on first GET
- Website Editor (`/admin/website-editor`) edits: Announcement Bar, Hero Slides, Categories, Best Sellers, Offer Banner, New Arrivals, Brand Story, Trust Badges, Testimonials, SEO, Footer
- Home page (`Home.tsx`) fetches `/api/homepage-settings` and falls back to static defaults if API unreachable

## Notes

- The esbuild binary at `node_modules/.pnpm/@esbuild+linux-x64@*/...` may need `chmod +x` after fresh installs
- The API server requires MongoDB URI and other secrets before it can start
- The storefront communicates with the API server on `/api` routes
- All pnpm catalog packages are pinned in `pnpm-workspace.yaml`
- `HomepageSettings` model: singleton pattern keyed on `_key: "singleton"`, auto-seeded on first GET of `/api/homepage-settings`
