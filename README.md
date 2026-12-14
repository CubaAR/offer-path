# Pathway Job Finder

A responsive React application for discovering job opportunities and organizing a job search.

## Development

```sh
npm install
npm run dev
```

## Checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

## Current scope

The app loads live job listings from Arbeitnow on the Jobs page and uses Supabase Authentication for email/password account creation and login. Saved jobs are stored in Supabase for the signed-in user; application tracking is not connected.

## Supabase Authentication

1. Create a Supabase project and open **Project Settings → API**.
2. Copy the project URL and the public `anon` key (or publishable key) into a new `.env` file using `.env.example` as a template:

   ```text
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
   ```

   Never put a Supabase `service_role` key in frontend environment variables. `.env` is ignored by git.
3. In **Authentication → URL Configuration**, set the Site URL to the app's origin (for local development, `http://localhost:5173`) and add each deployed/local origin to the Redirect URLs allow list.
4. In **Authentication → Providers → Email**, enable email/password sign-in. Choose whether email confirmation is required and configure the confirmation email template as needed.
5. Restart the Vite development server after changing `.env`.

Vite does not load `.env.example` automatically: copy it to `.env` and replace both placeholders with your project URL and `sb_publishable_...` key. The signup form stores the submitted name in Supabase user metadata as `full_name`. When email confirmation is enabled, users see a prompt to confirm their email before logging in. Missing or invalid local configuration disables form submission and is reported in the UI; authentication is not simulated.

### Saved jobs database

Apply [`supabase/migrations/20261019000100_create_saved_jobs.sql`](./supabase/migrations/20261019000100_create_saved_jobs.sql) in the Supabase SQL Editor before using cloud saved-job persistence. The migration creates the `public.saved_jobs` table, enforces one record per user/job pair, and enables row-level security policies that permit signed-in users to select, insert, and delete only records whose `user_id` is their own auth user ID. The browser client uses only the configured publishable key; it does not use a service-role key.

On the first saved-jobs load after sign-in, prior records at `pathway:saved-jobs:<user-id>` are copied to Supabase with an idempotent upsert. The browser copy is deliberately retained, and a per-account migration marker prevents removed cloud saves from being re-imported on later visits. If the migration has not been applied or the import fails, the UI reports the problem and leaves local records intact; retry after applying/fixing the migration.

## Job listings API

The integration uses Arbeitnow's public job-board endpoint:

```text
https://www.arbeitnow.com/api/job-board-api
```

The provider's [API documentation](https://documenter.getpostman.com/view/18545278/UVJbJdKh) and [API information](https://www.arbeitnow.com/blog/job-board-api) state that the public feed requires no API key and includes pagination. The live response exposes `links.next`, `meta.current_page`, and rate-limit headers; a live browser request also returned `Access-Control-Allow-Origin: *`. The site asks API users to respect its terms and link back to Arbeitnow; the Jobs page includes provider attribution.

Current limitations:

- The feed is Europe-focused; Arbeitnow separately provides a UK feed. It is not a global listings source. Set `VITE_JOBS_API_BASE_URL` to `https://www.arbeitnow.co.uk/api/job-board-api` to use the UK feed instead. This URL is public configuration, not a credential.
- Keyword and location inputs filter only the currently loaded API page. Live `?search=` and location-parameter probes returned records that did not match their filters, so server-side keyword/location filtering is not assumed or used.
- The observed API response contains 300 records per provider page. The Jobs page displays 25 filtered/sorted listings per client-side page and requests the next provider page only after the current provider page's client pages are exhausted. The total count across all provider pages is not known in advance.
- Salary is not shown because it was absent from the inspected live listing response. No salary is inferred.
- The listing feed includes the full description but no separate JSON detail route was verified. A job's details page uses the selected listing and can reload its provider page using the `apiPage` URL parameter.
- The live endpoint advertised a limit of 50 requests with 49 remaining in the observed response. The official docs do not specify the time window or a durable quota; callers should handle HTTP 429 and avoid excessive polling.
- Records missing required `slug` or `title` are skipped and counted. Missing optional fields receive explicit display-safe values.
- No API credentials are required or configured for the public Arbeitnow endpoint. Switching to APIs such as Adzuna would require registering for an `app_id` and `app_key`; do not expose private credentials in a client bundle.
