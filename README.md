# The Nura — Marketing Website

The public site at **[thenura.care](https://thenura.care)**. It covers the product
pages, app download, legal pages, the contact form, the newsletter signup and the
account-deletion page that the app stores require.

React 19 · Vite 8 · React Router 7 · react-markdown (blog) · Oxlint. Pages are prerendered to
static HTML at build time (SSR build + `scripts/prerender.mjs`). Hosted on Vercel.
Backend: [period-buddy-be](https://github.com/utkarshpayal/period-buddy-be).
All docs: [docs/README.md](docs/README.md) for this repo, and the system
[ARCHITECTURE.md](https://github.com/utkarshpayal/period-buddy/blob/main/docs/ARCHITECTURE.md) for how it fits with the app and API.

---

## Quick start

Requirements: Node.js 20 and npm.

```bash
npm install
npm run dev          # http://localhost:5173
```

Optional `.env` (copy `.env.example`):

| Key | Purpose |
|---|---|
| `VITE_API_URL` | Backend base **including `/api`**. Defaults: `http://localhost:5000/api` in `npm run dev`, `https://www.backend.thenura.care/api` in production builds. Also used by the build's prerender step to fetch blog posts. |

The API is called by the contact form, newsletter, account deletion, the blog
(`/api/blogs/public*`) and `/pricing` (`GET /api/subscriptions/pricing`, falling back to
the built-in prices in `src/lib/pricing.js`). Every other page is static.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Client build into `dist/`, SSR build into `dist-ssr/`, then `scripts/prerender.mjs` writes a static HTML file per page and per published article (plus `_shell.html` and `404.html`). If the blog API is unreachable the static pages are still written. Run in CI |
| `npm run preview` | Serve `dist/` locally |
| `npm run lint` | Oxlint (CI) |

---

## Pages

| Path | Page |
|---|---|
| `/` | Home |
| `/features`, `/pricing`, `/download`, `/diagnostics` | Product |
| `/about`, `/team`, `/careers`, `/contact`, `/faq` | Company |
| `/blog`, `/blog/topic/:topic`, `/blog/:slug` | Nura Journal (blog). Posts are written in the Admin Workspace/CMS and read live from the API's public blog endpoints (`/api/blogs/public*`), so a published post appears here with no site deploy. `?q=` searches, `?tag=` filters by subject. Topic labels/colors live in `src/lib/blog.js`. Saved articles (`/blog/saved`), reading progress ("Continue reading") and text size are kept in the reader's browser only (`src/lib/readerStore.js`); "Listen" uses the browser's built-in speech. |
| `/privacy`, `/terms`, `/data-protection` (`/hipaa`) | Legal |
| `/security` | Security & Safety: how data is protected, in plain words. Must match the API's `docs/SECURITY.md` (see [docs/README.md](docs/README.md)) |
| `/account/delete` | Delete an account (email code → confirm). Required by Google Play / App Store. |
| `/app` | Deep-link bounce page into the mobile app |

## Project structure

```
index.html               Meta tags, favicon, Open Graph
public/
├── favicon.svg, apple-touch-icon.png   Tab and home-screen icons
├── logo.png             PNG favicon fallback + the logo in search results' structured data (keep this path)
├── og-image.jpg         Link-preview image (1200×630); has the logo in it
├── robots.txt, sitemap.xml
└── .well-known/         apple-app-site-association + assetlinks.json: let
                         thenura.care links open the app (iOS Universal Links /
                         Android App Links, package com.uvin124.thenura)
src/
├── main.jsx, App.jsx    Entry + routes
├── pages/               One file per page
├── components/          Nav, Footer, Newsletter, PhoneFrame, …
│   └── blog/            BlogCard, BlogCover, TopicTag, AppCta, search, save, share and chart components
├── entry-server.jsx     SSR entry used by the prerender step
├── seo/                 Per-page titles, descriptions, canonical URLs and JSON-LD (shared by browser and prerender)
├── hooks/               useDocumentMeta (per-page title/meta), useSeo / usePageSeo (OG/canonical/JSON-LD), useReveal (scroll animations), useSpeech ("Listen")
├── lib/api.js           Backend calls (contact, newsletter, account deletion, blog with a 5-min in-memory cache)
├── lib/blog.js          Blog topic labels, dates, reading time, headings/TOC, image sizing
├── lib/pricing.js       Fallback pricing for /pricing
└── assets/images/       logo-mark.svg, logo-horizontal.svg (in-page logo), nura-loader.svg (page loader), screens/ (app screenshots)
scripts/prerender.mjs    Writes prerendered HTML after the client + SSR builds
vercel.json              Clean URLs, /hipaa → /data-protection redirect, unknown /blog/* → _shell.html;
                         /sitemap-blog.xml proxies the API's live blog sitemap
```

> **Don't change `.well-known/` casually.** `assetlinks.json` holds the app's
> signing-key fingerprint. If it doesn't match the Play Store signing key,
> thenura.care links stop opening the app.

## Deployment

Hosted on Vercel (`vercel.json`). Vercel's Git integration builds `main` with `npm run build` and serves `dist/`. Add a new page to `src/App.jsx` **and** to
`public/sitemap.xml`. The backend must allow this origin in `ALLOWED_ORIGINS` for the
forms to work.

## Contributing

Branch from `staging`, open a PR to `staging`; releases are `staging` → `main` PRs ([WORKFLOW.md](https://github.com/utkarshpayal/period-buddy/blob/main/docs/WORKFLOW.md)). CI runs `npm ci`, `npm run lint` and `npm run build`.
