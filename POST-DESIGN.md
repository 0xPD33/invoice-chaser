# Invoice Chaser — Feature Spec (Post-Initial-Design)

This doc covers everything agreed after the core app design was locked in: mock scenario fixtures, invoice PDF generation, drag-and-drop extraction, example templates in the UI, and deployment. The initial design (escalation ladder, tier math, Claude call structure, UI layout, Next.js/Vercel stack) lives elsewhere and isn't repeated here.

## Mock Scenario Fixtures

The problem: you can't tune the escalation ladder or tell whether tier 3 and tier 4 feel distinct without a labelled test set. Asking Claude for "50 invoice situations" in one go returns 50 variations of the same mid-range scenario. Generate across explicit axes instead.

### Variance axes

- **tier_target:** 1, 2, 3, 4, 5
- **response_pattern:** no_response, excuses, partial_payment, dispute, silent_after_promise
- **relationship_value:** one_off, ongoing, high_value_ongoing
- **amount_bucket:** small (<$500), mid ($500–5k), large ($5k–50k), enterprise ($50k+)
- **industry:** freelance_design, dev_agency, consulting, trades, accounting, marketing, photography, legal, coaching, manufacturing_supplier
- **writing_style:** terse_bullets, rambling_vent, professional_neutral, emotional_frustrated, first_time_unsure

Stratified sample across the grid — ~60 generated scenarios guaranteeing every tier and every response pattern is covered.

### Generation script

One Node/TS script, run once, output committed as `fixtures/scenarios.json`. One scenario per Claude call, temperature 1.0 (batching kills diversity). Claude generates the messy free-text paste, but the cell's ground truth (target tier, response pattern) is pre-specified — so fixtures arrive pre-labelled and `escalation.ts` can be asserted against them.

```ts
// pseudo-code
const cells = sampleStratified({
  must_cover: ["every tier_target", "every response_pattern"],
  total: 60,
});

for (const cell of cells) {
  const scenario = await claude.generate({
    system: SCENARIO_GENERATOR_PROMPT,
    user: `Generate an invoice-chase situation with these properties:
      ${JSON.stringify(cell)}
      Write it as the freelancer/business would paste it into our
      app — first person, messy, realistic. Include prior correspondence
      as they'd describe it ("I sent a nudge two weeks ago, no reply").`,
    tools: [{ name: "emit_scenario", schema: ScenarioSchema }],
  });
  scenarios.push({ ...cell, scenario });
}
```

### Generator prompt requirements

Baked into the system prompt:

- **Persona variance.** Industry + writing_style + emotional register. Without this, every scenario reads like the same person.
- **Messy prior correspondence.** 0–4 prior touchpoints described casually, dates approximate, some contradictory.
- **Idiomatic amounts.** `$2,340.50` not `$2000`. European users write `€2.340,50`. Stresses extraction.
- **Negative space.** Users won't always mention currency, exact overdue days, whether they've chased before. Leave gaps.

### Hand-curated edge cases

After the generated set, hand-write ~15 nasty cases the generator won't produce:

- Client died or went bankrupt (tier logic should collapse — needs human handling)
- Invoice is genuinely wrong and the client's dispute is valid
- User is the one being unreasonable (angry novel about a 5-day-overdue invoice)
- Non-English names, addresses, currency symbols
- Multi-invoice situations ("they owe me for three projects")
- Retainer/subscription billing disputes
- Criminal-adjacent vibes (ghosted client found under a different name on LinkedIn)

The generator won't invent these because its training data doesn't cluster there. You have to know the edges yourself.

### Usage loops

- **Tier math loop** (`escalation.test.ts`): Feed structured fields into `computeTier()`, assert against cell's `tier_target`. Pure function, runs in milliseconds.
- **End-to-end quality loop** (a script): Run full pipeline per fixture, dump all results to an HTML page, eyeball side-by-side. Don't automate with LLM-as-judge yet — your taste is better at this volume.

---

## Invoice PDF Generation

Users will drop real invoice PDFs into the app. Testing extraction on hand-crafted mocks that all use the same template teaches you nothing about real-world chaos. Generate PDFs using the same machinery real invoices come from.

### Three template engines

Real invoices come from wildly different sources. Covering the range requires multiple rendering approaches:

- **React-PDF (`@react-pdf/renderer`)** — modern SaaS-style invoices (Stripe, FreshBooks, Wave). Clean typography, logo top-left, totals right-aligned. ~60% of what real users will drop in.
- **Puppeteer rendering HTML templates** — "accountant exported to PDF from Word" look. Times New Roman, borders on everything, "INVOICE" in huge letters, terms in 8pt at the bottom. Ugly, but it's what half of small-business invoicing actually looks like.
- **pdf-lib with programmatic layout** — the janky ones. Slightly misaligned tables, inconsistent fonts, scanned-looking artifacts. 2008-era accounting software output that still exists in the wild.

Don't skip the ugly ones. Extraction has to survive them.

### Variance axes

- **template_style:** modern_saas, traditional_accountant, minimalist, legacy_ugly, european_formal
- **locale:** en-US, en-GB, de-DE, en-AU, fr-FR
- **currency:** USD, EUR, GBP, AUD, CAD
- **line_items:** 1, 2–5, 6–15, 20+
- **tax_style:** none, single_rate, multi_rate, reverse_charge_vat, gst_breakdown
- **amount_scale:** small, mid, large, enterprise
- **payment_terms:** Due on receipt, Net 15, Net 30, Net 60, 30 days end of month
- **has_logo, has_po_number, has_notes:** boolean

Stratified sample → ~40 PDFs, committed to the repo.

### Realism details

What separates "looks like an invoice" from "indistinguishable from a real invoice":

- **Real company names and addresses.** Faker with locale set correctly (`faker.locale = 'de'` → actual German addresses, not "New Germany, CA"). Generate fake VAT numbers that pass the checksum for the locale.
- **Industry-plausible line items.** Dev agency invoices `"Sprint 14 — feature development, 80 hrs @ $150/hr"`, not `"Services — 1 — $12,000"`. Keep an industry → line-items dict and pull from it.
- **Plausible invoice numbers.** `INV-2026-00847` not `INV-001`. Sequence-y, year-prefixed, realistic digit counts.
- **Fiscal dates that make sense.** Issue date 30–90 days ago, due date is issue + terms. Don't cluster all dates on the 1st of the month.
- **Bank details or payment instructions.** European invoices show IBAN + BIC. US invoices show ACH routing + account or "Pay via [Stripe link]." Match the locale.
- **Occasional imperfections.** One in five: rounding discrepancy in total (off by 1 cent), line item where unit × qty ≠ extended total, date format that doesn't match locale. This is what real accounting software spits out.

### Directory structure

```
/fixtures/invoices/
  generator.ts              — orchestrator
  templates/
    modern-saas.tsx         — React-PDF
    traditional.html        — Handlebars template for Puppeteer
    minimalist.tsx          — React-PDF
    legacy-ugly.ts          — pdf-lib programmatic
    european-formal.tsx     — React-PDF with EU VAT formatting
  data/
    line-items-by-industry.json
    company-name-fragments.json
  output/                   — *.pdf, committed to repo
  manifest.json             — ground truth per PDF:
                              { filename, expected_extraction: {...} }
```

`manifest.json` is load-bearing. Same idea as scenario fixtures: each PDF has known-good extracted fields committed alongside, so extraction tests assert against ground truth.

---

## Drag-and-Drop + PDF Extraction

User drops a PDF, app extracts invoice fields, pre-fills the situation form, user adds context about prior correspondence, submits.

### Extraction approach: Claude with PDF input, not OCR

Claude's API accepts PDFs natively as document blocks. No Tesseract, no pdf-parse, no separate vision pipeline. Send the PDF bytes, Claude reads them directly (including scanned/image-based PDFs via vision), returns structured JSON.

Genuinely recent capability shift. Two years ago this was pdf-parse + Tesseract + regex + bounding-box logic. Now it's one API call.

```ts
const response = await anthropic.messages.create({
  model: "claude-sonnet-4-5",
  max_tokens: 1024,
  tools: [{ name: "emit_invoice", input_schema: InvoiceSchema }],
  tool_choice: { type: "tool", name: "emit_invoice" },
  messages: [{
    role: "user",
    content: [
      {
        type: "document",
        source: {
          type: "base64",
          media_type: "application/pdf",
          data: base64Pdf,
        },
      },
      {
        type: "text",
        text: "Extract invoice fields. If a field is not present or unclear, return null rather than guessing.",
      },
    ],
  }],
});
```

The "return null rather than guessing" line is load-bearing. LLMs will confidently invent a due date without explicit permission to say "not present."

### Extraction schema

```ts
{
  vendor: {
    name: string | null,
    address: string | null,
    email: string | null,
    tax_id: string | null,        // VAT, EIN, etc
  },
  client: {
    name: string | null,
    address: string | null,
  },
  invoice_number: string | null,
  issue_date: string | null,       // ISO
  due_date: string | null,         // ISO
  payment_terms: string | null,    // "Net 30" etc, raw
  currency: string | null,         // ISO 4217
  subtotal: number | null,
  tax: { rate: number, amount: number }[] | null,
  total: number | null,
  line_items: {
    description: string,
    quantity: number | null,
    unit_price: number | null,
    amount: number | null,
  }[],
  payment_instructions: string | null,
  notes: string | null,
  extraction_confidence: "high" | "medium" | "low",
  extraction_warnings: string[],   // "total doesn't match sum of line items"
}
```

`extraction_warnings` is Claude checking its own work — verify arithmetic (sum of line items = subtotal, subtotal + tax = total) and flag discrepancies. Those discrepancies often catch extraction errors, sometimes they're genuine invoice errors the user should know about.

### Upload mechanics

- **react-dropzone** for the dropzone. Handles drag-drop, paste, click-to-upload, file validation. Don't roll your own.
- **Max file size: 5MB.** Reject larger. Real invoices are under 1MB.
- **Accept:** `application/pdf` only for MVP. Images and Word docs later if users ask.
- **Client flow:** file → base64 → POST to `/api/extract`. Edge route, 5–15 second response.
- **No file storage.** PDF bytes hit the edge route, go to Anthropic, extraction JSON returns, bytes discarded. Sidesteps a whole compliance conversation.

### UI flow

1. User drags PDF (or clicks, or pastes) — dropzone handles all three.
2. File uploads to edge route, base64-encoded.
3. Claude extracts. Show a skeleton with "Reading your invoice..."; stream fields as they appear if you want to be fancy.
4. Form populates: vendor, client, amount, due date, days overdue (computed from due_date vs today).
5. Fields show extraction confidence — low-confidence fields highlighted yellow with a "double-check this" note.
6. Below auto-filled fields: the free-text area for "what's been said so far" — the thing the PDF can't tell you.
7. User reviews, edits if needed, clicks "Draft my chase."

Key UX rule: **never hide extracted fields behind a "trust us" button.** Show them, let users correct. Extraction errors happen. Catching them here costs 5 seconds; catching them after a wrongly-drafted email goes out costs a client.

### Cost and limits

Claude charges for PDF pages at roughly the token equivalent of rendered content — a 1-page invoice is ~1500–2500 input tokens, ~$0.01 per extraction at Sonnet rates. Heavy users won't move the needle on your bill.

Anthropic caps PDFs at 32MB and 100 pages per document. Well above anything real invoices need.

---

## Example Templates Next to the Dropzone

Instead of forcing users to find and upload a PDF, show clickable example invoices alongside the dropzone. Lowest-friction possible first-run experience.

### Layout

Dropzone on the left (or top on mobile), a 2×3 or 3×2 grid of example invoice thumbnails on the right. Each thumbnail:

- Small PDF preview (first page rendered as PNG, ~200×280px)
- Label below: "Dev agency — 45 days overdue"
- Optional badge: "High tier" / "Dispute" / "European VAT" — whatever makes the scenario interesting

Click a thumbnail → that PDF loads into the extraction flow exactly as if the user had dropped it. Same endpoint, same UI path, same result.

### Source

The examples come from the fixture set already being generated in the PDF generation section. Pick 6 that span the range:

1. **Modern SaaS invoice, 30 days overdue** — the common case
2. **European invoice with VAT reverse charge** — shows the app handles non-US
3. **Legacy ugly PDF, 75 days overdue** — shows extraction survives bad inputs
4. **Large enterprise invoice, multiple line items** — shows scale handling
5. **Minimalist freelance invoice, 15 days overdue** — tier 1 example
6. **Disputed / partial payment scenario** — shows the app handles non-happy-path

Each thumbnail tells a small story about what the app can handle. It's documentation through example.

### Implementation

```ts
// app/examples/registry.ts
export const examples = [
  {
    id: "saas-30",
    label: "Dev agency — 45 days overdue",
    badge: "Most common",
    pdf: "/fixtures/invoices/saas-30.pdf",
    thumbnail: "/fixtures/invoices/thumbnails/saas-30.png",
  },
  // ...5 more
];
```

Thumbnails pre-rendered at generation time (pdf-lib or Puppeteer can export the first page as PNG), committed to the repo alongside the PDFs. No runtime rendering. Everything loads from static assets.

Click handler fetches the PDF as a blob, feeds it into the same extraction pipeline the dropzone uses:

```ts
async function loadExample(example: Example) {
  const blob = await fetch(example.pdf).then(r => r.blob());
  const file = new File([blob], `${example.id}.pdf`, { type: "application/pdf" });
  handleFile(file);  // same function the dropzone calls
}
```

One code path for both dropped files and example clicks. Keep it that way — any divergence is a source of bugs where "it works with the examples but not my real invoice."

---

## Deployment

### Vercel

Push to GitHub, connect the repo, add `ANTHROPIC_API_KEY` as an environment variable, done. Auto-deploys on push to main, previews on every PR. Four minutes from repo to live URL.

For this specific app — Next.js 15, edge API routes, no database, one env var — Vercel is so obviously right that picking anything else is a mild red flag. It's what Next.js is designed to deploy to, edge runtime Just Works, streaming Just Works, free tier covers you until you have actual users.

### Steps

1. `gh repo create invoice-chaser --private --source=. --push`
2. vercel.com → Add New → Project → pick the repo
3. Framework preset auto-detects as Next.js, leave defaults
4. Environment Variables → add `ANTHROPIC_API_KEY`
5. Deploy

### Timeout gotcha

Vercel edge routes have a **25-second timeout on Hobby, 60 seconds on Pro**. The single Claude call returning extraction + recommended + softer + firmer + follow-ups + final notice is a chunky generation — 8–15 seconds typical, could spike to 25+ on a bad day with long input.

Two implications:

- **Stream the response.** Already planned for UX, now it's load-bearing. Streaming means the client starts receiving tokens within ~1 second; timeout only matters if total generation exceeds it.
- **Use edge runtime, not Node.** `export const runtime = "edge"` at the top of API routes. Better streaming on Vercel, effectively zero cold starts. Node serverless has weirder streaming semantics and you'll fight them.

If generations somehow blow past 60s even on Pro (unlikely outside Opus + long input), split into two sequential calls (extraction + tier first, then drafts) or move to Vercel Fluid Compute. Don't pre-optimize.

### Future infrastructure

For MVP, nothing else. When features get added:

- **Accounts / saved drafts / scheduled sending** → Supabase (Postgres + auth). Keep it decoupled — don't marry Supabase Auth to Next middleware more than necessary.
- **Email sending (chase automation)** → Resend. Ex-Vercel people, integrates cleanly.
- **Background jobs (scheduled follow-ups)** → Vercel Cron for simple cases, Inngest when you need durable workflows. Start Cron, graduate later.
- **Analytics** → Vercel Analytics for pageviews, PostHog for product events.
- **Error tracking** → Sentry free tier.

Each is a separate managed service with a generous free tier, each independently replaceable. For a product you want other people to pay for, "it works and I never think about it" beats "I own every layer" until revenue justifies an infra engineer.

### Alternatives considered

- **Cloudflare Workers + Pages** — competitive, better runtime, cheaper at scale. But Next.js on Cloudflare via `@opennextjs/cloudflare` still has rough edges vs Vercel's first-party support. Worth it if Cloudflare-pilled, not for a weekend MVP.
- **Fly.io** — fine, but containerizing Next.js to run it on Fly when Vercel deploys natively in four minutes. Pay the Vercel tax ($0 until users) and reclaim the weekend.
- **Self-host on the Minisforum** — no. Customer-facing SaaS goes on managed infra. Your hardware is for the agent farm.
- **Railway / Render** — optimized for "Dockerfile + Postgres," not what this is.

### Cost trajectory

- **0 users:** $0. Vercel Hobby + Anthropic pay-per-use (~$2 during development).
- **First paying users, <100:** $0 infra + $20/mo Vercel Pro (60s timeout, remove footer) + ~$30/mo Anthropic. ~$50.
- **500 users, moderate use:** Vercel Pro still fine, Anthropic $200–400/mo depending on usage. Firmly profitable at $19/mo subscription.
- **Cost panic:** Prompt caching on system prompt saves ~90% on input tokens. If Anthropic bills dominate, route extraction to Haiku, keep Sonnet for drafting. Future-you problem.

---

## Build Order

Closing the loop end-to-end before widening fixtures is the rule. Over-engineering templates for fields extraction turns out not to need is the trap.

1. One PDF template (modern-saas), generate 5 PDFs, commit.
2. Extraction endpoint with Claude PDF call + schema.
3. Eval script: extraction vs manifest, print field-level diff.
4. Dropzone UI wired to endpoint.
5. Fields-with-confidence UI.
6. Scenario generator → 60 scenarios.
7. Escalation tier math + tests against scenario fixtures.
8. Draft generation endpoint (the core Claude call with tool schema).
9. Result UI (recommended / softer / firmer / follow-ups / final notice).
10. Example templates grid next to dropzone.
11. Landing polish + copy.
12. Deploy to Vercel.
13. Expand PDF generator → 40 PDFs, full variance.
14. Full eval pass, fix regressions.
