# LeetSquad

**Live:** https://leetsquad-woad.vercel.app

A private daily LeetCode leaderboard for friends. Everyone links a LeetCode username, and LeetSquad reads their accepted submissions through a LeetCode MCP server and ranks the squad every day.

**Stack:** Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, PostgreSQL with Prisma, NextAuth, `@jinzcdev/leetcode-mcp-server`.

## Run it locally

You need Node.js 22.12 or newer.

```bash
npm install
cp .env.example .env          # then fill in NEXTAUTH_SECRET (openssl rand -base64 32)
docker compose up -d          # PostgreSQL
npm run db:migrate            # create the tables
npm run db:seed               # optional: a demo squad with made-up people
npm run dev                   # http://localhost:3000
```

**No Docker?** Run `npm run db:local` in a second terminal instead of `docker compose up -d`. It runs a real PostgreSQL from `node_modules` and keeps its data in `.data/`.

The seed prints a demo login and the invite code `DEMO42`. Demo people are never synced with LeetCode. Run the seed again to give them fresh solves for today.

| Command | What it does |
| --- | --- |
| `npm run build`, `npm start` | Production build and server |
| `npm test` | Unit tests for scoring, timezones and MCP parsing |
| `npm run lint`, `npm run typecheck` | Static checks |
| `npm run db:migrate:dev` | Create a migration after editing `prisma/schema.prisma` |

### Google sign-in

Optional. Create an OAuth client in the Google Cloud console with the redirect URI `<NEXTAUTH_URL>/api/auth/callback/google`, then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. The button is hidden until both are set.

## The LeetCode MCP server

There are two ways to connect. Neither needs a LeetCode login.

**Bundled, over stdio (default).** Leave `LEETCODE_MCP_URL` empty. The app starts `@jinzcdev/leetcode-mcp-server` as a child process on first use and restarts it if it dies.

**Your own server, over Streamable HTTP.** Use this on hosts that don't allow child processes, or to share one server between app instances:

```bash
npx @jinzcdev/leetcode-mcp-server --transport http --port 3333
# .env
LEETCODE_MCP_URL="http://127.0.0.1:3333/mcp"
```

Set `LEETCODE_MCP_TOKEN` if a proxy in front of it expects a bearer token.

| MCP tool | Used for |
| --- | --- |
| `get_user_profile` | Checking that a username exists before saving it |
| `get_recent_ac_submissions` | Recent accepted submissions (`recentAcSubmissionList`) |
| `get_problem` | Difficulty, looked up once per problem and then cached in the `Problem` table |

The code is in `src/lib/leetcode`: `mcp-client.ts` (connection), `normalize.ts` (parsing), `service.ts` (what the app calls).

## How counting works

- A problem counts once per person per day, however often it's accepted. Solving it again on another day counts again, so week and all-time totals are the sum of the daily ones.
- Days follow the squad's timezone. Nothing is reset at midnight; the day is worked out when the leaderboard is read. Changing the timezone regroups past days too.
- Ranking: problems solved, then points (Hard 3, Medium 2, Easy 1), then whoever finished their last problem first.
- All-time covers everything LeetSquad has tracked, including the recent solves imported when someone links their username.

`SolvedProblem` is unique on `[userId, problemSlug, solvedDate]`, where `solvedDate` is a UTC day. One person can be in squads with different timezones, so each row also keeps the first and last accepted time of that day. That is enough to place the solve correctly in any squad's day.

### Limits

- LeetCode returns only the 20 most recent accepted submissions. If someone gets more than 20 accepted between two syncs, the oldest are missed.
- If a profile hides its submissions, LeetCode returns an empty list and the member stays at 0.
- Linking checks that a LeetCode username exists, not that you own it. Each username can be linked to one account.

## Syncing

- **Sync now** syncs the whole squad, with a 90 second cooldown per squad.
- **In the background**, every 30 minutes for everyone in a squad, and at 11:59 PM in each squad's own timezone. This runs inside the Next.js server.
- A person is never fetched twice within 60 seconds, so running several instances is safe.

In production the server also syncs everyone when it starts. On a host that sleeps when idle, a plain request to any page is therefore enough to wake it and update the scores. `.github/workflows/sync.yml` does that every 30 minutes. A late run is still correct, because solves are counted by their LeetCode timestamp.

An external scheduler can also call `GET /api/cron/sync` for everyone, or `GET /api/cron/sync?scope=end-of-day` for only the squads whose day is ending, with `Authorization: Bearer <CRON_SECRET>`.

## API

All routes return JSON and use the session cookie. Errors look like `{ "error": "message" }`.

| Route | Purpose |
| --- | --- |
| `POST /api/auth/register` | Create an email account |
| `POST /api/leetcode/verify` | Look up a LeetCode profile without saving it |
| `PUT /api/me/leetcode` | Link a profile and import recent solves |
| `GET`, `POST /api/groups` | List your squads, create one |
| `POST /api/groups/join` | Join with an invite code |
| `GET`, `PATCH`, `DELETE /api/groups/:id` | Details, edit (owner), delete (owner) |
| `POST /api/groups/:id/invite-code` | Replace the invite code (owner) |
| `DELETE /api/groups/:id/members/:userId` | Leave, or remove someone (owner) |
| `POST /api/groups/:id/sync` | Sync now; `429` with `retryAfter` during the cooldown |
| `GET /api/groups/:id/leaderboard?period=today\|yesterday\|week\|all` | Rankings, today's feed, streaks and heatmaps |
| `GET /api/cron/sync` | Scheduled sync, authorised by `CRON_SECRET` |

## Deploying

**One server.** Set `DATABASE_URL`, `NEXTAUTH_URL` (your public URL) and `NEXTAUTH_SECRET`, run `npm run db:migrate`, then `npm run build` and `npm start`.

**Vercel and Render.** The same repository is deployed twice:

| | Vercel | Render |
| --- | --- | --- |
| Runs | Pages | API routes, LeetCode MCP server, background sync, migrations |
| Config | Defaults | `render.yaml` |
| `DATABASE_URL` | pooled connection string | direct one, same database (migrations need it) |
| `NEXTAUTH_URL` | the Vercel URL | the Vercel URL |
| `NEXTAUTH_SECRET` | same | same |
| `BACKEND_URL` | the Render URL | not set |
| `CRON_SECRET` | not set | optional |

The browser only talks to Vercel, which forwards `/api` to `BACKEND_URL`, so the session cookie stays on one domain. Pages read the database directly and stay fast while Render is asleep.

`BACKEND_URL` is read at build time: redeploy Vercel after changing it.

The scheduled sync needs no setup on GitHub. If the backend address changes, update it in `.github/workflows/sync.yml`.

On Render's free plan the backend sleeps after 15 idle minutes, and the first request after that takes about a minute.

Rate limits on sign-in, username lookups and joining are kept in memory, so they apply per server process.
