# Rouletteal — Architecture

Rouletteal is a calm, editorial daily practice app for technical interviews. You
draw a question at random, explain your approach aloud for AI feedback, and
write a solution in a browser-based code workspace. The old "interview
simulator" flow (Practice/Interview modes, session state machine, timers,
Submit) has been removed in favour of this single quiet loop:

```
draw → question → explain (voice) → code → solved
```

## Stack

| Layer        | Technology |
|--------------|------------|
| Framework    | TanStack Start (React + TanStack Router + Start server functions) on Vite 8 |
| Language     | TypeScript |
| Styling      | Tailwind CSS (cream / pine green / muted orange "Paper & Pine" theme) |
| Animations   | framer-motion |
| Editor       | `@monaco-editor/react` |
| Data/state   | `@tanstack/react-query` (client cache), `useUserData` hook, localStorage collections store |
| Auth         | Supabase Auth (email/password + Google OAuth) |
| Database     | Supabase (Postgres), migrations in `supabase/migrations/` |
| AI           | OpenRouter (`https://openrouter.ai/api/v1`) — server-side only |
| Deploy       | Cloudflare Workers via Nitro (`preset: cloudflare-module`) |

## Source layout

```
src/
  routes/                 TanStack Router file-based routes
  components/             UI + feature components
  hooks/                  useUserData (auth + data cache)
  lib/                    data layer, AI, collections store, utils
  data/questions.ts       static question pool + filter metadata
  integrations/
    supabase/             client (browser/anon), types, auth-attacher (session attach)
```

## Routes

- `/` — home. Hero, then a filter bar + roulette wheel. Once a question is
  drawn it becomes a preview, and the page flows: question card ("Draw again"),
  voice coach, code workspace, progress call-to-action.
- `/auth` — sign in / sign up (email/password + OAuth).
- `/reset-password` — password reset flow.
- `/library` — browse the full question pool with filters.
- `/notes` — your saved notes.
- `/history` — practice log + voice reviews.
- `/progress` — analytics dashboard (goal, streak, heatmap, topics, AI score).
- `/profile` — account, avatar upload, session/auth management.

## Core components

- `SiteHeader` — fixed header, page intro, rich footer (defined in one file).
- `FilterBar` + `Roulette` — pick filters and draw a random question.
- `QuestionDetail` — shows the drawn question's prompt.
- `VoiceCoach` — records an explanation and calls the AI for feedback.
- `CodeWorkspace` — Monaco editor, language selector, local sandbox run,
  scratchpad. Emits a "solved" event when done. The timer shown is a passive
  elapsed-time display, not a mode.
- `QuestionActions` — the single source of truth for favoriting, bookmarking,
  revision toggles, notes and "open" links. Used on the home page,
  QuestionDetail, Library and History.
- `ProgressDashboard` / `ContributionHeatmap` — practice analytics.
- `AccountMenu` — user menu in the header.

## Data layer

- `src/data/questions.ts` — a static, shipped-in-bundle pool of questions with
  categories, difficulty, topics, sheets (NeetCode 150, Blind 75, Striver A2Z,
  Striver SDE, Love Babbar, Grind 169, Top Interview 150…), companies, and
  filter metadata.
- `src/lib/userData.ts` — Supabase CRUD helpers (solve, note, recording,
  session, activity, profile).
- `src/hooks/useUserData.ts` — React Query wrapper exposing `signedIn`,
  `profile`, `solved`, `notes`, `recordings`, `activity`, `sessions` and
  mutation helpers. Local (signed-out) solves are tracked in component state.
- `src/lib/collections.ts` — localStorage-backed store
  (`rouletteal.collections.v1`) for favorites/bookmarks/revisions, used by
  `QuestionActions`.
- `src/lib/ai.functions.ts` — the only AI surface (see below).

### Database tables (Supabase)

`profiles`, `solved_questions`, `notes`, `activity`, `sessions`, `recordings`
plus supporting tables/RLS defined in `supabase/migrations/`. All reads/writes go
through the browser (anon/publishable) client in
`src/integrations/supabase/client.ts` and are constrained by RLS — there are no
server-side data functions. The service-role key is used only by
`scripts/import-questions.mjs` (question-bank seeding) and never touches the
client bundle.

## Auth

Supabase Auth only:

1. **Email/password** and **Google OAuth** (`src/routes/auth.tsx`,
   `src/lib/auth.tsx`).
2. On the server, `src/integrations/supabase/auth-attacher.ts` (registered in
   `src/start.ts`) forwards the session cookie so SSR renders the signed-in
   state; the browser client keeps the session.

Signed-out visitors can still use the core draw/explain/code loop; saving
requires an account.

## AI (voice feedback)

- `evaluateExplanation` (`src/lib/ai.functions.ts`) is a TanStack Start server
  function. It calls OpenRouter (`https://openrouter.ai/api/v1`, OpenAI-compatible)
  with the recorded audio.
- Transcription uses an audio-capable model
  (`OPENROUTER_TRANSCRIBE_MODEL`, default `openai/gpt-audio-mini`) via chat
  completions with an `input_audio` part. Feedback uses `OPENROUTER_MODEL`
  (default `openrouter/free`) with `response_format: json_object`, falling back
  to JSON parsing from text if the model rejects json mode.
- Returns a structured `VoiceFeedback`: `transcript`, `correctness`,
  `communication`, `technical`, `overall`, `verdict`, `strengths[]`,
  `improvements[]`.
- Requires `OPENROUTER_API_KEY` (server-side only — see `ENVIRONMENT.md`).
  Audio requests need a small OpenRouter credit balance (≥ $0.50); the free
  feedback route works without one.
- `VoiceCoach` records with `MediaRecorder` and posts the audio blob; the server
  response is rendered as a score + strengths/improvements and persisted as a
  recording.

## Code execution

There is **no remote/VM code runner**. `CodeWorkspace.run()` executes user code
locally in a sandboxed `new Function` (JS/TS only). It is a scratchpad for
writing solutions, not a verified judge.

## How the home page works

1. `FilterBar` + `Roulette` render while no question is drawn. Drawing sets a
   `preview` question (filters are then hidden).
2. The preview shows the question plus a "Draw again" control and the
   `QuestionActions` toolbar.
3. `VoiceCoach` and `CodeWorkspace` appear for the current question.
4. When the user marks a question solved, `onSolved` records a solve and (when
   signed in) a session; if voice feedback exists it is attached to the
   session. Solved questions are tracked locally and highlighted on the wheel
   via `localSolvedIds`.

## Build & deploy

- `npm run dev` — local dev server (Vite, port 8080).
- `npm run build` — client + SSR build, then Nitro bundles a
  Cloudflare-module worker, then `scripts/fix-ssr-csrf.mjs` patches a
  TanStack-Start+nitro `_ssr` chunking bug (a circular import makes
  `defaultCsrfMiddleware` read `createCsrfMiddleware` before its chunk
  initializes). The patch runs every build and fails loudly if the pattern
  changes.
- Deploy output lives in `.output/` and is git-ignored.
- `npm run preview` — run the built worker locally.

## Out-of-scope / legacy (removed)

- `ModeChooser`, `ResumeCard`, `activeSession` and the interview session state
  machine were removed.
- The old README's Next.js / Prisma / PostgreSQL / OpenAI claims are obsolete;
  this project has never used those.
- The Lovable build plugin (`@lovable.dev/vite-tanstack-config`) and the Lovable
  AI gateway / cloud OAuth were removed. Build config is a native
  `vite.config.ts`; AI goes through OpenRouter.
