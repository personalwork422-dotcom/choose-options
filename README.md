# SAT Academy — Platform Brief

A responsive, teacher-friendly feature planner. The teacher selects the platform capabilities they want, enters contact and academy details, reviews the brief, and submits it.

## Stack
- Static HTML/CSS/JavaScript frontend (served by Vercel)
- Vercel serverless function at `/api/submit`
- Supabase Postgres for durable submissions
- Resend for email notifications

## Required environment variables

Set these in Vercel for Production, Preview, and Development as appropriate:

| Variable | Description |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service-role key (server only; never expose in browser) |
| `RESEND_API_KEY` | Resend API key |
| `RESEND_FROM_EMAIL` | Sender using a verified Resend domain |
| `TEACHER_NOTIFICATION_EMAIL` | Inbox that should receive completed feature briefs |

Copy `.env.example` to `.env.local` for local development.

## Database setup

Run the SQL in `supabase/schema.sql` in the Supabase SQL Editor. Row Level Security is enabled and there are no public read/write policies. The Vercel function writes with the server-only service-role key.

## Local run

This project has no build step. Run with Vercel CLI:

```bash
npm install -g vercel
vercel dev
```

Then open the local URL printed by Vercel. Configure the environment variables before testing submissions.

## Deploy

Connect this GitHub repository to a Vercel project. Vercel will serve `index.html` and expose `api/submit.js` as a serverless function. Add all five environment variables before inviting the teacher to submit.

## Privacy and security
- Input is validated and length-limited on the server.
- Supabase service-role credentials are used only inside the serverless function.
- Anonymous browser clients cannot read or write the submissions table.
- Email notification failures are reported; a saved submission is not silently discarded.
