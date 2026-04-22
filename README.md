# Invoice Chaser

Paste a free-text description of an unpaid-invoice situation. Get back a chase email at the right escalation tier, plus softer/firmer alternatives, a +7 / +14 / +30 day follow-up sequence, and a final-notice template.

## Setup

```bash
bun install
cp .env.local.example .env.local
```

Fill in `.env.local`:

- `ANTHROPIC_API_KEY` — required. Get one at https://console.anthropic.com/settings/keys
- `ANTHROPIC_MODEL` — optional, defaults to `claude-opus-4-7`
- `NEXT_PUBLIC_SUPABASE_URL` — pre-filled, points at the project
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — required for auth + history; from the Supabase dashboard (Settings → API)

Then run the schema migration. In the Supabase dashboard SQL editor, paste the contents of `supabase/migrations/0001_init.sql` and run it. This creates the `drafts` table with row-level security.

If you want a custom-branded magic-link email, configure the email sender in the Supabase dashboard (Auth → Email Templates). The defaults work out of the box.

```bash
bun dev
```

Open http://localhost:3000.

Anonymous users can generate drafts. Signed-in users get auto-save and a sidebar of past drafts.

## PDF upload

Drop a PDF invoice into the dropzone on the home page (or click one of the example invoices). The text layer is parsed with `unpdf` and sent to the LLM for structured-field extraction. Scanned/image-only PDFs return a warning — type the situation manually instead.

Example PDFs ship in `public/examples/`. Regenerate them with:

```bash
bun run scripts/generate-example-invoices.tsx
```

## Test

```bash
bun test
```
