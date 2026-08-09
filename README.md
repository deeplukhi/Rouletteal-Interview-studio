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
