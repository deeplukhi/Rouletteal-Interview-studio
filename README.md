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
- **Question library** — browse the full pool (`src/data/questions.ts`) with
  the same filters.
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
- Lovable AI Gateway for voice transcription + explanation feedback
- Deploys to Cloudflare Workers (Nitro)

See `ARCHITECTURE.md` for a deep dive and `ENVIRONMENT.md` for setup/secrets.

## Local development

```sh
npm install
cp .env.example .env   # fill in Supabase + LOVABLE_API_KEY values
npm run dev
```

Other scripts: `npm run build` (production build), `npm run preview` (run the
built worker locally), `npm run lint`, `npm run format`.

## Deployment

`npm run build` emits a Cloudflare-module worker in `.output/`. Deploy with
`npx nitro deploy --prebuilt` or push to main if your Lovable/Cloudflare
integration is set to auto-deploy.

## Built with Lovable

This project was built with [Lovable](https://lovable.dev). Continue developing
in the [Lovable editor](https://lovable.dev/projects/6c93ee26-4aca-4048-bdb3-fc7c4ebd499a)
— every change made in Lovable is committed straight to this repository, and
pushes to `main` sync back into Lovable.
