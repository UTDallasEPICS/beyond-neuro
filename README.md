# BeyondNeuro

BeyondNeuro is a web app of calm, untimed brain-health activities for **stroke survivors and
older adults**. It is a UT Dallas EPICS project. Anyone can open an activity and start: there is
no account, no password, no timer, and no score.

---

## Table of Contents

1. [Conceptual Overview](#conceptual-overview)
2. [User Roles](#user-roles)
3. [User Workflows](#user-workflows)
4. [Functional Requirements (by page)](#functional-requirements-by-page)
5. [Tech Stack](#tech-stack)
6. [Third-Party Integrations](#third-party-integrations)
7. [Development Environment Setup](#development-environment-setup)
8. [Migration Scripts / Data Import](#migration-scripts--data-import)
9. [Deployment Notes](#deployment-notes)
10. [Project Structure](#project-structure)
11. [Testing](#testing)
12. [Further Documentation](#further-documentation)

---

## Conceptual Overview

BeyondNeuro gives people recovering from a stroke, or living with memory changes, a gentle
daily routine of cognitive, creative, and physical exercises. The design follows a few rules
that hold across the whole app:

- **No sign-up.** Every activity is public. Nothing asks for an email or password before the
  person can begin.
- **Calm and untimed.** There are no countdowns and no scores. Mistakes get gentle hints
  instead of red X's, and the person can skip at any time.
- **Accessible.** Large text, big tap targets (at least 72 px), strong contrast, visible focus
  rings, screen-reader labels, and `prefers-reduced-motion` support. The goal is WCAG 2.1 AA.
- **Graded difficulty.** Most activities have levels (often 7) so a person can start easy and
  move up when they're ready.
- **Private by default.** Answers, journal entries, and progress stay in the browser
  (`localStorage`) on the person's own device. Several activities can be printed to keep or
  share.
- **Installable.** The app is a Progressive Web App (PWA), so it can be added to a phone or
  tablet home screen and opened full screen.

The activities are grouped into **nine therapy modules**:

| Module                      | What it trains                                             |
| --------------------------- | ---------------------------------------------------------- |
| Reminiscence Therapy        | Autobiographical memory, identity, conversation            |
| Reality Orientation         | Awareness of date, time, and daily plans                   |
| Coloring & Visual Art       | Focus, fine motor control, color perception                |
| Puzzles & Games             | Attention, visual memory, word recognition                 |
| Music Therapy & Rhythm      | Timing, breathing, memory for lyrics                       |
| Digital & VR Training       | Reaction speed, attention, everyday money skills           |
| Writing & Calligraphy       | Handwriting, letter tracing, typing, sentence building     |
| Dual-Task Physical Exercise | Moving and thinking at the same time (balance + cognition) |
| Horticultural Therapy       | Routine, planning, hands-on movement                       |

## User Roles

| Role                                            | Status                      | What they do                                                                                                                                                                                                                                                                                                |
| ----------------------------------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Participant** (stroke survivor / older adult) | Live                        | The main user. Opens activities without logging in, picks a level, and works through exercises at their own pace. Can print journals, life stories, and the weekly calendar.                                                                                                                                |
| **Caregiver / family member**                   | Live (no separate view yet) | Sits with the participant, helps them choose activities, reads prompts aloud, and uses the printable outputs to start conversations. A dedicated **caregiver dashboard** is planned (REQ-F-15, Winter 2026).                                                                                                |
| **Registered user**                             | Scaffolded, not wired up    | Passwordless email sign-in (Better Auth + email OTP) exists on the server, with a profile-image upload API. The `/auth` page UI is in place but does not call the auth client yet, and the client route guard is disabled. Intended for future features such as saved progress and the caregiver dashboard. |
| **Developer / maintainer**                      | —                           | Runs the app locally, manages the database with Drizzle, and ships to AWS through GitHub Actions.                                                                                                                                                                                                           |

## User Workflows

### Participant

1. Open the landing page (`/`) and select **Start an activity** (or pick a module card).
2. On `/activities`, choose one of the nine modules.
3. Inside a module, use the tabs at the top to switch between its activities (for example,
   _Matching game_, _Word search_, _Picture puzzle_).
4. Pick a level (where offered) and do the activity. Ask for a hint, undo, skip, or reset
   whenever needed. There is no timer.
5. For writing-based activities (journal, life story, photo memories, weekly calendar), the
   answers save automatically to the device. Select **Print** to get a paper copy.
6. Optionally, install the app to the home screen using the **Install app** button in the
   activity menu or the browser's "Add to Home Screen" option.

### Caregiver

1. Open the app on the participant's device (no login needed).
2. Choose an activity together. Reminiscence prompts and Photo Memory Starters are designed
   as conversation starters between the participant and a caregiver.
3. For Dual-Task exercises, read the safety notes, stand nearby, and use the seated options
   when balance is a concern.
4. Print journals, life stories, or the weekly calendar to share with family or clinicians.

### Registered user (future — backend ready, UI not connected)

1. Go to `/auth` and enter an email address that already exists in the database.
2. Receive a 6-digit one-time code by email and enter it to sign in.
3. Use authenticated APIs, such as uploading a profile picture (`/auth-tracker` is a
   developer test page for this).

### Developer

1. Set up the environment (see [below](#development-environment-setup)).
2. Create a feature branch from `dev`, make changes, and add or update tests in `tests/nuxt/`.
3. Open a pull request. CI runs lint, type-check, and Vitest.
4. Merge to `dev`. Promote to `stage` and then `prod` to deploy to AWS.

## Functional Requirements (by page)

The full requirement register, with status and mapping, is in
[`requirements.md`](requirements.md). Below are the operations each page supports today.

### Landing — `/`

- Explain what BeyondNeuro is and who it's for.
- Show a "how it works" section (pick an activity → choose a level → take your time).
- List all nine modules with links into each.
- Fade sections in on scroll, unless the user prefers reduced motion.

### Activity Library — `/activities`

- List the nine modules with an icon and a description.
- Sidebar (desktop) or menu (mobile) to jump between modules from any activity page.
- **Install app** button in the sidebar/menu to add the PWA to the home screen, where the browser supports it.

### Reminiscence Therapy — `/activities/reminiscence/*`

| Page                    | Operations                                                                                                                       |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `life-story`            | Overview of the three reminiscence activities, each with a "try it now" sample.                                                  |
| `life-story-prompts`    | Answer gentle yes/no and open questions about one's life, by level. Answers save to the device; print the finished life story.   |
| `photo-memory-starters` | View familiar photos (dog, bicycle, teapot, etc.) with prompts to spark memories. Write responses, save them locally, and print. |
| `journal`               | Short structured journal prompts about favorite people, places, and stories. Save locally; print.                                |

### Reality Orientation — `/activities/reality-orientation/*`

| Page                    | Operations                                                                                                          |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `/` (Today's Plan)      | Show the current day, date, and time. Add, check off, and remove items on a daily to-do list (saved to the device). |
| `whiteboard` (Calendar) | Write or draw plans on a board for the current week; print it. (`/activities/whiteboard` redirects here.)           |
| `findObject`            | Look at a picture of a familiar room and find the everyday objects in it.                                           |

### Coloring & Visual Art — `/activities/coloring/*`

| Page                    | Operations                                                                                                                                                 |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/` (Mirrored coloring) | Tap or drag on a canvas; strokes are mirrored to make symmetric patterns.                                                                                  |
| `paint-by-number`       | Seven levels of pictures. Pick a color from the palette and fill each numbered shape. Wrong colors give a gentle hint; supports free-choice mode and undo. |
| `color-mixing`          | Mix paints to match a target color. Seven levels, from two colors up to four.                                                                              |

### Puzzles & Games — `/activities/puzzles/*`

| Page                | Operations                                         |
| ------------------- | -------------------------------------------------- |
| `/` (Matching game) | Turn over cards to find matching flower pairs.     |
| `word-search`       | Find short, familiar words in a large-letter grid. |
| `picture-puzzle`    | Swap pieces of a familiar photo back into place.   |

### Music Therapy & Rhythm — `/activities/music/*`

| Page                  | Operations                                                                                                                                                                                                    |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/` (Rhythm exercise) | Follow a calm visual pulse and breathe with it; optional spoken cues (browser text-to-speech).                                                                                                                |
| `sing-along`          | Choose an audio file from the device, enter the song title and artist, and the app fetches time-synced lyrics (from LRCLIB) that scroll with the music. Users can paste lyrics manually and nudge the timing. |
| `drums`               | Play seven different drums freely, record a beat, and play it back, or try one of three challenges (copy a pattern, follow the lights, or follow the sounds).                                                 |

### Digital & VR Training — `/activities/digital-vr/*`

| Page                                           | Operations                                                                                    |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `/` and `reaction-time` (Reaction Color Match) | Match colored tiles across seven levels, from simple choices to two-color sequences.          |
| `rhythm-tiles`                                 | Tap falling tiles in time with the beat across seven levels; progress is saved on the device. |
| `counting-money`                               | Count U.S. bills and coins to reach a total, at the user's own pace.                          |

### Writing & Calligraphy — `/activities/writing/*`

| Page                                   | Operations                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------ |
| `/` and `calligraphy`                  | Trace letters and words with a finger, stylus, or mouse.                       |
| `writing-prompt` (Writing Practice)    | Type words at simple, medium, and harder levels.                               |
| `sentence-completion` (Guided Writing) | Build personal sentences and short messages from word choices or free writing. |

### Dual-Task Physical Exercise — `/activities/dual-task/*`

| Page                | Operations                                                                                                                                                        |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                 | Overview of the dual-task exercises, with safety guidance and related modules. Exercise cards, a caregiver guide, and a weekly tracker are listed as coming soon. |
| `walking-counting`  | Walk or march in place while counting backward by 1s, 2s, 3s, or 7s.                                                                                              |
| `reach-and-reflect` | Seated balance work: reach while naming items in a category.                                                                                                      |
| `clap-it-out`       | Clap the syllables of words, phrases, and sentences; the app can read them aloud.                                                                                 |

### Horticultural Therapy — `/activities/horticulture/*`

| Page             | Operations                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------- |
| `/` (Plant care) | Set water and light each day and watch a plant grow.                                        |
| `garden`         | Plant each flower in its matching spot in a garden bed.                                     |
| `tree-trimming`  | Trim a leafy tree into a shape (ball, cone, heart, and more) or a free shape. Seven levels. |

### Sign-in — `/auth` (not yet connected)

- Enter an email and request a one-time code; enter the 6-digit code to sign in.
- The form exists, but the calls to `authClient.emailOtp.*` are still `TODO`.

### Server API

| Route                        | Auth             | Operation                                                                |
| ---------------------------- | ---------------- | ------------------------------------------------------------------------ |
| `GET /api/health`            | Public           | Returns 200 and a timestamp; used by the AWS load balancer health check. |
| `/api/auth/*`                | Public           | Better Auth endpoints (send OTP, sign in, get session, sign out).        |
| `GET /api/users`             | Session required | Lists users (id, name, email, verified flag, has-image flag).            |
| `POST /api/users/upload`     | Session required | Uploads a profile image for the signed-in user.                          |
| `GET /api/users/:id/profile` | Session required | Returns a user's profile image with the right `Content-Type`.            |

All other `/api/*` routes return **401** without a session (`server/middleware/auth.ts`).

## Tech Stack

BeyondNeuro uses **Nuxt**, a meta-framework, so the frontend and backend live in one project:
Vue pages and components in `app/`, and Nitro server routes in `server/`.

| Layer               | Technology                                                                                                       |
| ------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Meta-framework      | [Nuxt 4](https://nuxt.com/) (Vue 3 + Vue Router, Nitro server, Vite)                                             |
| Language            | TypeScript                                                                                                       |
| UI components       | [Nuxt UI v4](https://ui.nuxt.com/) (built on Tailwind CSS v4 and Reka UI)                                        |
| Styling             | [Tailwind CSS v4](https://tailwindcss.com/), with brand colors as CSS variables in `app/assets/css/main.css`     |
| Extra components    | [Vue Bits](https://vue-bits.dev/) via [jsrepo](https://jsrepo.dev/) (downloaded into `app/components/vue-bits/`) |
| Images              | `@nuxt/image`                                                                                                    |
| PWA                 | `@vite-pwa/nuxt` (Workbox service worker, offline page) and `@vite-pwa/assets-generator` for icons               |
| Database            | [SQLite](https://sqlite.org/) through `better-sqlite3`                                                           |
| ORM / migrations    | [Drizzle ORM](https://orm.drizzle.team/) and `drizzle-kit`; `drizzle-zod` generates Zod schemas from tables      |
| Validation          | [Zod](https://zod.dev/) (forms, environment variables)                                                           |
| Authentication      | [Better Auth](https://www.better-auth.com/) with the Email OTP plugin                                            |
| Email               | [Nodemailer](https://nodemailer.com/) over SMTP                                                                  |
| File type detection | `file-type` (checks uploaded images by their bytes)                                                              |
| Testing             | [Vitest](https://vitest.dev/), `@nuxt/test-utils`, `@vue/test-utils`, `happy-dom`                                |
| Lint / format       | ESLint (`@nuxt/eslint`), Prettier with `prettier-plugin-tailwindcss`                                             |
| Type checking       | `vue-tsc` via `nuxi typecheck`                                                                                   |
| Package manager     | [pnpm](https://pnpm.io/) 10                                                                                      |
| Runtime             | Node.js 22 (LTS)                                                                                                 |
| Container           | Docker (multi-stage `Dockerfile`, `node:lts-alpine`)                                                             |
| CI/CD               | GitHub Actions                                                                                                   |
| Hosting             | AWS (ECR, ECS, S3, Lambda)                                                                                       |

**Other helpful tools:** [Drizzle Studio](https://orm.drizzle.team/drizzle-studio/overview)
(`pnpm db:studio`) to browse the database, the
[Vue DevTools](https://devtools.vuejs.org/) / Nuxt DevTools (on by default in dev), and the
VS Code extensions recommended in `.vscode/extensions.json`. An API client such as Postman or
`curl` is handy for the `/api/*` routes. Design mockups are in `figma/`.

## Third-Party Integrations

| Service                                                         | Used for                                                                                                                                                                                  | Where                                                                             |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| **Better Auth**                                                 | Session and passwordless email-OTP authentication. Stores users, sessions, accounts, and verification codes in SQLite through the Drizzle adapter. Scaffolded but not yet used by the UI. | `server/utils/auth.ts`, `server/api/auth/[...all].ts`, `app/utils/auth-client.ts` |
| **SMTP email (e.g. Gmail) via Nodemailer**                      | Sends the 6-digit sign-in code. Any SMTP host works; the example config uses Gmail.                                                                                                       | `server/utils/auth.ts`                                                            |
| **LRCLIB** (`lrclib.net`)                                       | Free public lyrics API with no key. The Sing Along activity calls it from the browser to fetch time-synced lyrics for the song the user picked.                                           | `app/components/activities/music/SingAlong.vue`                                   |
| **Web Speech API** (browser built-in)                           | Reads cues and words aloud in Rhythm Exercise and Clap It Out. No account or key.                                                                                                         | `RhythmExercise.vue`, `app/composables/useClapItOut.ts`                           |
| **Web Audio API** (browser built-in)                            | Generates drum and tile sounds.                                                                                                                                                           | `app/utils/drumKit.ts`, `RhythmTiles.vue`                                         |
| **Font providers** (Google Fonts, Bunny, Fontshare, Fontsource) | Nuxt UI's font module downloads web fonts at dev/build time.                                                                                                                              | automatic via `@nuxt/ui`                                                          |
| **Vue Bits registry**                                           | Source for copy-in UI components using `jsrepo`.                                                                                                                                          | `jsrepo.config.ts`, `components.json`                                             |
| **GitHub Actions**                                              | CI (lint, type-check, test) and deploys.                                                                                                                                                  | `.github/workflows/`                                                              |
| **AWS**                                                         | ECR stores the Docker image, S3 holds migration bundles, a Lambda runs database migrations, ECS runs the container. GitHub signs in to AWS with OIDC (no stored keys).                    | `.github/workflows/deploy.yml`                                                    |

The project does **not** use HubSpot, Stripe, Auth0, or any payment or CRM service.

## Development Environment Setup

These steps assume **Node.js 22+**, **pnpm 10** (`npm i -g pnpm`), and **Git** are already
installed. Docker is only needed if you want to build the production image locally.

### 1. Clone the repository

```bash
git clone https://github.com/UTDallasEPICS/beyond-neuro.git
```

```bash
cd beyond-neuro
```

Day-to-day work happens on the `dev` branch:

```bash
git checkout dev
```

### 2. Install dependencies

```bash
pnpm install
```

`postinstall` runs `nuxt prepare`, which generates the `.nuxt/` types. `better-sqlite3` is a
native module; pnpm is allowed to build it in `pnpm-workspace.yaml`.

### 3. Configure environment variables

```bash
cp .env.example .env
```

| Variable              | Required | Description                                                                                                                   |
| --------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`        | **Yes**  | SQLite file path. Default `file:./dev.db` (created in the project root, ignored by Git). The app refuses to start without it. |
| `BETTER_AUTH_SECRET`  | For auth | Long random string used to sign sessions. Generate one with `openssl rand -base64 32`.                                        |
| `BETTER_AUTH_URL`     | For auth | Base URL of the app, `http://localhost:3000` in development.                                                                  |
| `EMAIL_HOST`          | For auth | SMTP server, e.g. `smtp.gmail.com` (port 587, STARTTLS).                                                                      |
| `EMAIL_USER`          | For auth | SMTP username (the sending email address).                                                                                    |
| `EMAIL_PASS`          | For auth | SMTP password. For Gmail, use an [App Password](https://support.google.com/accounts/answer/185833), not your normal password. |
| `EMAIL_FROM`          | For auth | The "From" address on sign-in emails.                                                                                         |
| `UPLOAD_STORAGE_PATH` | No       | Folder for uploaded profile images. Default `public/images`.                                                                  |

You only need `DATABASE_URL` to run every activity. The other values are needed only to test
sign-in.

### 4. Initialize the database

Create `dev.db` and apply the migrations in `drizzle/`:

```bash
pnpm db:migrate
```

Optionally, add a starter user so you can test sign-in. First open `scripts/seed.ts` and
change the email address to one you can receive mail at, then run:

```bash
pnpm db:seed
```

Other database commands:

| Command            | What it does                                                                                          |
| ------------------ | ----------------------------------------------------------------------------------------------------- |
| `pnpm db:generate` | After you edit `server/db/schema.ts`, create a new SQL migration in `drizzle/`. Commit it.            |
| `pnpm db:migrate`  | Apply any pending migrations to the database in `DATABASE_URL`.                                       |
| `pnpm db:push`     | Push schema changes straight to the database without a migration file (quick local experiments only). |
| `pnpm db:studio`   | Open Drizzle Studio in the browser to view and edit data.                                             |
| `pnpm db:seed`     | Run `scripts/seed.ts`.                                                                                |

To start fresh, delete `dev.db` and run `pnpm db:migrate` again.

### 5. Start the development server

```bash
pnpm dev
```

Open <http://localhost:3000>. To check the server is up, visit
<http://localhost:3000/api/health>; it should return a JSON timestamp.

### 6. Set up authentication (optional)

Activities don't need a login, so skip this unless you're working on sign-in.

1. Fill in `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and the `EMAIL_*` values in `.env`.
2. Make sure your email is in the `user` table (step 4's seed, or add it in `pnpm db:studio`).
   The OTP flow only signs in existing users.
3. Restart `pnpm dev`.
4. To finish wiring the UI:
   - In `app/pages/auth.vue`, replace the two `TODO`s with
     `authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in' })` and
     `authClient.signIn.emailOtp({ email, otp })`.
   - In `app/pages/auth-tracker.vue`, replace the logout `TODO` with `authClient.signOut()`.
   - If some pages should require a login, re-enable the commented-out guard in
     `app/middleware/auth.global.ts`, and let the public pages (`/`, `/activities/**`) through
     so activities stay open to everyone.
5. Server routes are already protected: any `/api/*` route other than `/api/auth/*` and
   `/api/health` needs a session. In a handler, call `requireUser(event)` from
   `server/utils/session.ts` to get the signed-in user.

### 7. Everyday commands

| Command                          | What it does                                            |
| -------------------------------- | ------------------------------------------------------- |
| `pnpm dev`                       | Start the dev server with hot reload.                   |
| `pnpm test` / `pnpm test:watch`  | Run the Vitest suite once, or re-run on save.           |
| `pnpm lint` / `pnpm lint:fix`    | Run ESLint (and fix what it can).                       |
| `pnpm format`                    | Format everything with Prettier.                        |
| `pnpm typecheck`                 | Type-check the whole project.                           |
| `pnpm build` then `pnpm preview` | Build for production and run that build locally.        |
| `pnpm pwa:icons`                 | Regenerate PWA icons from `public/pwa/icon-source.png`. |

To try the production container locally:

```bash
docker build -t beyond-neuro .
```

```bash
docker run --rm -p 3000:3000 --env-file .env beyond-neuro
```

## Migration Scripts / Data Import

**No data import is currently needed.** No existing partner system or dataset has been
identified to import from; if one comes up, add the import script under `scripts/` and
document it here. The activity content (prompts, levels, word lists, coloring pictures, photos) is part of
the code in `app/data/` and `public/activities/`.

- Participant data (journals, life stories, to-do lists, progress) is stored in each
  browser's `localStorage` and never sent to the server. There is nothing to migrate between
  servers. Clearing browser data erases it, so encourage participants to print what they
  want to keep.
- The only server-side tables are the Better Auth tables (`user`, `session`, `account`,
  `verification`). Their schema changes are handled by the Drizzle migrations in `drizzle/`,
  which run automatically on deploy (see below).
- `scripts/seed.ts` is the only seed script; it seeds the sing-along songs and a starter test user.

## Deployment Notes

The app is deployed on **AWS**, using the shared UT Dallas EPICS infrastructure, through
GitHub Actions. The partner does not run their own servers.

**Branches and environments**

| Branch                                | What happens                                                               |
| ------------------------------------- | -------------------------------------------------------------------------- |
| Any pull request, and pushes to `dev` | CI only: `pnpm lint`, `pnpm typecheck`, `pnpm test` (`test.yml`).          |
| `stage`                               | CI, then deploy to the **stage** environment (`stage.yml` → `deploy.yml`). |
| `prod`                                | CI, then deploy to **production** (`prod.yml` → `deploy.yml`).             |

**Deploy pipeline** (`.github/workflows/deploy.yml`), in this order so that a failed
migration never ships:

1. **Build** an ARM64 Docker image (no push yet).
2. **Migrate:** zip `drizzle/`, `server/db/`, `scripts/`, and the config, upload it to S3, and invoke the
   `npts-migration-<repo>-<env>` Lambda, which applies the migrations (and seeds if
   `SEED_MIGRATION` is `true`).
3. **Push** the image to Amazon ECR, tagged `stage` or `prod`.
4. **Deploy:** force a new deployment of the `<repo>-<env>-service` ECS service.

**Required GitHub settings** (Settings → Secrets and variables → Actions):

| Name               | Type                | Value                                                                                   |
| ------------------ | ------------------- | --------------------------------------------------------------------------------------- |
| `ACTIONS_ROLE_ARN` | Secret              | IAM role GitHub assumes through OIDC, e.g. `arn:aws:iam::<account-id>:role/<role-name>` |
| `CLUSTER_NAME`     | Secret              | ECS cluster name                                                                        |
| `REPOSITORY`       | Variable            | ECR repository / project name (also used to name the Lambda, S3 path, and ECS service)  |
| `SEED_MIGRATION`   | Variable (optional) | `true` to run the seed script during migration                                          |

The AWS region is set to `us-east-2` in `deploy.yml`. The AWS side (ECR repository, IAM OIDC
role, ECS cluster and service, migration Lambda, S3 bucket) must exist before a deploy can
succeed; these are provisioned by the EPICS infrastructure team, not by this repository.

**Runtime notes**

- The container runs `node .output/server/index.mjs` on port **3000**. The load balancer
  health check is `GET /api/health`.
- Set the same environment variables as `.env` on the ECS task (at minimum `DATABASE_URL`,
  plus the auth and email values once sign-in is enabled). Point `DATABASE_URL` and
  `UPLOAD_STORAGE_PATH` at persistent storage; files written inside the container are lost on
  redeploy.
- The PWA uses `registerType: 'prompt'`, so a new version waits until the app is closed
  instead of reloading during an activity.

## Project Structure

```
app/
  pages/            Routes: landing (index.vue), /activities/**, /auth
  components/       Shared components; activities/<module>/ holds each activity
  composables/      Reusable logic (e.g. useClapItOut, useLifeStoryPrompts)
  data/             Activity content and level definitions
  layouts/          The "activity" page layout
  middleware/       Client route guard (auth, currently disabled)
  utils/            Auth client, color mixing, drum kit audio
  assets/css/       Tailwind entry and brand CSS variables
server/
  api/              API routes (auth, health, users)
  middleware/       API auth gateway (401 for unauthenticated requests)
  db/               Drizzle schema
  utils/            Database client, Better Auth config, env validation, session helper
drizzle/            Generated SQL migrations
scripts/            Database seed and dev scripts
public/             Static files: activity images, PWA icons, offline page
tests/nuxt/         Vitest tests
docs/               Guides (testing, MCP servers, ADR template)
wpr/                Weekly progress reports
figma/              Design files
requirements.md     Requirement matrix and change log
```

## Testing

```bash
pnpm test
```

The tests need no `.env`, database, email, or browser. They render real components in a Nuxt
environment with `happy-dom`. New behavior should come with a test in `tests/nuxt/`. CI runs
the suite on every pull request. See [`docs/testing.md`](docs/testing.md) for a beginner's
guide.

## Further Documentation

- [`requirements.md`](requirements.md): requirement matrix and change log
- [`docs/testing.md`](docs/testing.md): how to run, read, and write tests
- [`docs/mcp.md`](docs/mcp.md): recommended MCP servers for AI coding assistants
- [`docs/adr/`](docs/adr/): architecture decision record template

## License

MIT
