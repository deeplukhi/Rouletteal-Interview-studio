# Rouletteal

A calm, editorial daily practice app for technical interviews. Draw a question
at random, explain your approach aloud for AI feedback, then write a solution
in the built-in code workspace.

```
draw → question → explain (voice) → code → solved
```

## Features

- **Roulette wheel** — draw a random question, filtered by difficulty, sheet,
  topic, company, or solved/revision status.
- **Question library** — browse the full pool (stored in Supabase, seeded via
  `supabase/migrations/20260809000002_seed_question_bank.sql`) with the same
  filters.
- **Voice coach** — record your explanation before coding; AI returns a
  transcript, scores for correctness/communication/technical, and bullet-point
  improvements.
- **Code workspace** — Monaco editor with JS/TS local sandbox run and a
  scratchpad. Elapsed time is shown passively (no timed mode).
- **Favorites & revision** — bookmark, favorite and mark-for-revision any
  question; persisted in localStorage.
- **Notes** — save notes per question.
- **History** — every solved question and voice review, with quick actions.
- **Progress** — daily goal, streak, practice heatmap, topic coverage and AI
  communication score.

## Tech

- [TanStack Start](https://tanstack.com/start) (React + TanStack Router + server
  functions) on Vite
- TypeScript · Tailwind CSS · framer-motion · `@monaco-editor/react`
- Supabase (auth, Postgres, storage)
- AI gateway for voice transcription + explanation feedback
- Deploys to Cloudflare Workers (Nitro)

See `ARCHITECTURE.md` for a deep dive and `ENVIRONMENT.md` for setup/secrets.

## Local development

```sh
npm install
cp .env.example .env   # fill in Supabase + AI gateway (OPENROUTER_API_KEY) values
npm run dev
```

Other scripts: `npm run build` (production build), `npm run preview` (run the
built worker locally), `npm run lint`, `npm run format`.

## Deployment

`npm run build` emits a Cloudflare-module worker in `.output/`. Deploy with
`npx nitro deploy --prebuilt` (or your own Cloudflare CI).

### Verify social link previews

The home route defines its Open Graph and Twitter metadata in
`src/routes/index.tsx`. The preview image is a public static asset at
`public/og-image.png` (1200 × 627). If the production hostname changes, update
`siteUrl` in the home route.

After deploying, check the initial SSR HTML and public image without signing in:

```sh
curl -fsSL -A LinkedInBot https://rouletteal.prov1.workers.dev/ | grep -oE '<meta[^>]+(og:|twitter:)[^>]*>'
curl -fsSL -A LinkedInBot -o /dev/null -w '%{http_code} %{content_type}\n' https://rouletteal.prov1.workers.dev/og-image.png
curl -fsSL -A LinkedInBot https://rouletteal.prov1.workers.dev/robots.txt
```

The HTML should include `og:title`, `og:description`, `og:url`, and an absolute
HTTPS `og:image`; the image should return `200 image/png`. The existing
robots.txt permits all crawlers. If requests from LinkedIn itself fail, inspect
Cloudflare access/security events before changing any rules.

Finally, inspect the homepage URL in
[LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) to refresh
the cached preview, then retry adding the link to LinkedIn.

### Free GitHub Pages launch link

If a social platform cannot reach the Cloudflare hostname, the static
`docs/` launch page provides an alternative URL with the same project
screenshot and complete Open Graph metadata. It does not host or proxy the app.

After merging the launch-page changes, enable GitHub Pages once in
**Settings → Pages → Build and deployment → Deploy from a branch**.
Choose `main` and `/docs`, then save. Wait until GitHub reports that the site
is deployed at:

https://deeplukhi.github.io/Rouletteal-Interview-studio/

Inspect this GitHub Pages URL (not the Workers URL) in LinkedIn Post Inspector.
The static page returns HTML with the preview metadata and its own copy of
the PNG. In a browser, it opens the same Cloudflare application after a brief
notice, with an explicit fallback link if JavaScript is unavailable.
Actual LinkedIn preview generation must be verified after publishing; if the
scraper follows the client-side navigation and still fails, the static page
can instead be kept as a manual-click launch page.

To update the preview later, keep `docs/og-image.png` in sync with
`public/og-image.png`.
