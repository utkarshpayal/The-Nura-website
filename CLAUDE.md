# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Working rules (all Nura repos)

The full flow is in [docs/WORKFLOW.md](https://github.com/utkarshpayal/period-buddy/blob/main/docs/WORKFLOW.md) in the app repo. The guard hook in `.claude/hooks/guard.mjs` enforces the 🔒 rules.

1. **Branch first:** `git switch -c <type>/<name> origin/staging` (`feat`, `fix`, `chore`, `docs`, `refactor`). 🔒 No commits on `main`.
2. 🔒 **Never push to `main` or force-push `main`/`staging`.** Push your branch only when asked, then a PR goes to `staging`. `main` changes only through a reviewed `staging` → `main` release PR, or a hotfix PR (branch from `origin/main`, then merge `main` back into `staging`).
3. **Leave other people's uncommitted changes alone.** Don't commit, stash, reset or discard them; use a `git worktree` from `origin/staging` instead.
4. 🔒 **Secrets:** never read, print, copy or commit `.env*` (except `.env.example`), keystores or credentials, or read secret values from AWS. Name the key and let the person set the value. A new env var goes in `.env.example` and in every environment (prod and staging).
5. 🔒 **Production is opt-in:** read-only checks are fine. Changing AWS, Vercel, EAS production or live data needs the person's explicit go-ahead, and the hook asks each time. Do it on staging first.
6. **Verify before done:** run `npm run lint` and `npm run build`, the same checks CI runs. Report failures with their output.
7. **Docs in the same change:** keep this file, the API docs and the cross-repo contracts (WORKFLOW.md §7) in sync with the code.
8. **Stay in scope**, and list other problems you spot instead of fixing them unasked. Work inline: no subagents unless asked.
9. **Commits and PR titles:** `<type>(<scope>): <summary>`, imperative, lowercase, ≤ 72 characters. Fill in the PR template.

## This repo: marketing website

The public site at `thenura.care`: product pages, blog (read live from the API), legal pages, contact and newsletter forms, account deletion, and the `/app` deep-link bounce page. React 19 · Vite · React Router 7 · Oxlint, JavaScript (no TypeScript). How it fits the system: [ARCHITECTURE.md](https://github.com/utkarshpayal/period-buddy/blob/main/docs/ARCHITECTURE.md). Detail: `README.md`, `docs/README.md`.

```bash
npm install
npm run dev       # http://localhost:5173
npm run lint      # oxlint; CI check
npm run build     # CI check
```

- **Backend:** `src/lib/api.js`. `VITE_API_URL` (includes `/api`); unset it's `http://localhost:5000/api` in dev and `https://www.backend.thenura.care/api` in builds. Vercel Preview for `staging` should set `https://stage.backend.thenura.care/api`, or previews post forms to production.
- **Layout:** `src/pages/` (one per page), `src/components/` (`blog/` for the journal), `src/hooks/` (`useDocumentMeta`, `useSeo`, `useReveal`), `src/lib/blog.js`.
- **Blog bodies** are rich text from the admin editor: Markdown plus the allowlist in `src/lib/richText.js` (palette-named `<span data-color>`, `<mark data-color>`, `<u>`), rendered by `react-markdown` with `rehype-raw` then `rehype-sanitize` (that schema is the allowlist; anything else is stripped). ` ```chart ` blocks draw with `components/blog/RichChart.jsx`; an image with a Markdown title becomes a figure with a caption.
- **Getting the app:** `components/GetApp.jsx` is the one pair of install buttons (Google Play, and `WEB_APP_URL` = `https://app.thenura.care` for iPhone, which has no App Store release: Share → Add to Home Screen, steps on `/download#iphone`). `/app` opens the same path in the web app on iPhone and desktop. Phones on Home and Features are `components/AppPhone.jsx`: the app's screens drawn in code (no screenshots), so update them when the app's look changes and keep the backend's `utils/cycle.js` rules in their example data.
- **Pricing** (`src/pages/Pricing.jsx`) reads the backend's public `GET /api/subscriptions/pricing` (same summary as the app) and draws `src/lib/pricing.js#FALLBACK_PRICING` first and on any error. Keep that fallback in step with the backend's `utils/pricing.js#PRICING_2026`. Premium is prepaid: never write "renews", "unlimited" or a price the backend doesn't sell. The founding offer shows only when the API returns it. Rollout notes: the app repo's `docs/pricing-2026.md`.
- **A new page** goes in `src/App.jsx`, `public/sitemap.xml` **and** `src/seo/site.js#PAGES` (its title and description; the page calls `usePageSeo('/path')`).
- **Features opening:** `components/OnlyInNura.jsx` is the dark hero on `/features`: three things most period apps lack, as a list that steps by itself (stops when one is picked, off under reduced motion) beside a coded demo of each.
- **SEO / prerender:** `npm run build` is `vite build`, then `vite build --ssr src/entry-server.jsx` and `scripts/prerender.mjs`, which renders every page in `PAGES` and every published article (from the blog API, `VITE_API_URL` else production) to its own HTML file (`dist/features.html`, `dist/blog/<slug>.html`…) with its title, description, canonical, Open Graph and JSON-LD (`src/seo/site.js`, shared with the browser) and the full text, so crawlers and link previews never depend on JavaScript. Blog pages carry their data (`window.__NURA_BLOG_DATA__` → `seedBlogData`; pages read it with `peekBlog`/`peekBlogs`) so they draw instantly and refresh quietly. `vercel.json`: `cleanUrls`, unknown `/blog/*` (articles newer than the build) → `dist/_shell.html`, anything else → `dist/404.html` with a real 404, `/hipaa` → 301 `/data-protection`. An article published after a deploy is still readable (the shell) but gets its own HTML only on the next build, so trigger a Vercel deploy hook on publish. Code that runs during render must not touch `window`/`document` (put it in an effect); `/app` is the one client-only page. A CommonJS package the prerender imports needs `ssr.noExternal` in `vite.config.js`.
- **Prescription check** (`/verify#<code>`, `src/pages/VerifyPrescription.jsx`): opened by the QR code on every prescription; shows whether it's valid, replaced or cancelled and what to compare, from the backend's `POST /api/prescriptions/verify`. The code stays after the `#` so it never reaches a log; don't move it into the path or query, and don't add analytics to this page. Client-only, `noindex`, not in the sitemap. The path is printed on paper, so it can't change.
- **Nura Together** (`/together`, `/together/:code`; `src/pages/Together.jsx` + `src/together/`): the couples party game, linked from Nav and Footer. It talks to the backend's `/api/together/*` and a WebSocket on `/together` (derived from `VITE_API_URL`, contract in the backend's `docs/API_DOCUMENTATION.md` § Nura Together); the server owns every score. `net/client.js` is the socket client (guest token in `localStorage`, acks, reconnect, server clock offset), `net/store.js` the shared state (`useSyncExternalStore`), `ui/` the screens, `games/` one folder per game. The landing (`ui/Home.jsx`, `tgh-` classes) uses the home page's berry/rose/coral look with animated SVG characters from `ui/GameArt.jsx` (`tga-` classes, still under reduced motion); emojis are only for avatars, reactions and in-game pieces. Duo Dash predicts the local runner with `games/duo-dash/physics.js`, which must stay identical to the backend's `src/together/duoDashPhysics.js`. It's client-only (`CLIENT_ONLY` in `scripts/prerender.mjs`, so a `noindex` shell and not in `sitemap.xml`); `vercel.json` rewrites `/together/:code` to it. The backend origin must allow this site in `ALLOWED_ORIGINS` for the socket in production. Local play without Mongo: run the backend's `src/scripts/togetherDevServer.js` and set `VITE_API_URL=http://localhost:5055/api`.
- **Don't edit `public/.well-known/`** without a reason: `assetlinks.json` holds the Play signing-key fingerprints, and a wrong one stops thenura.care links from opening the app.
- **`/security` must match** the backend's `docs/SECURITY.md`. Legal pages change only on request.
- **Deploy:** Vercel; `main` → production. The forms need this origin in the backend's `ALLOWED_ORIGINS`.
