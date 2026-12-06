# IBOS

Next.js, Supabase and Tailwind dashboard for IB Diploma students.

## Setup

1. Create a Supabase project and run `supabase/schema.sql` in its SQL editor.
2. In Authentication > URL Configuration, set the Site URL and add
   `http://localhost:3000/auth/callback` (plus your production equivalent) as a redirect URL.
3. `cp .env.example .env.local` and fill in the project URL and anon key.
4. `npm install && npm run dev`

`npm run build`, `npm run lint` and `npm test` should all pass.

## Syllabus content

Outlines live in `lib/syllabus/data/`. Lines ending `[HL]` or `[SL]` only appear
to students at that level. See `subject-guides/README.md`.
