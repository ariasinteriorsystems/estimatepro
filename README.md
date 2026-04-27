# EstimatePro

A SaaS app for construction contractors to create estimates and beautiful client proposals.

Built with Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn-style UI components, Supabase (auth + database + storage), and `@react-pdf/renderer` for PDF generation.

## Features

- Marketing landing page
- Email + password auth (Supabase)
- Dashboard listing all of a user's estimates with status badges
- New estimate flow with plan upload (PDF / images) to Supabase Storage
- AI-powered "Analyze Plans" (Claude vision) that extracts project type, rooms, trades, and quantities, then seeds line items priced with default LA County rates (configurable in `lib/rates.ts`)
- Per-estimate chat widget that answers questions about uploaded plans (e.g. "What is the ceiling height in the master bath?")
- Estimate editor with editable line items, auto-calculating totals, and draft saving
- Branded proposal generator with client info, terms, and PDF export
- Public, shareable proposal page (`/p/[token]`) clients can view and accept without an account

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your Supabase project values:

```bash
cp .env.example .env.local
```

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
ANTHROPIC_API_KEY=sk-ant-your-key
```

You can find the Supabase values in **Supabase → Project Settings → API**. `ANTHROPIC_API_KEY` is required for plan analysis and the plan-chat feature — get one at [console.anthropic.com](https://console.anthropic.com/).

### 3. Set up the database

In your Supabase project, open the SQL editor and run the contents of [`supabase/schema.sql`](./supabase/schema.sql).

This will:

- Create `profiles`, `estimates`, and `line_items` tables
- Enable row-level security with owner-only policies
- Create an auto-profile trigger when new users sign up
- Create `get_public_proposal` and `accept_public_proposal` RPCs (used by the public proposal route)
- Create the `plans` and `logos` storage buckets and policies

### 4. Run the dev server

```bash
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Project structure

```
app/
  (auth)/             — login + signup (auth shell layout)
  (app)/              — protected app shell (dashboard, estimate editor, proposal generator)
  p/[token]/          — public proposal view (no auth required)
  auth/callback/      — Supabase email-confirmation callback
components/
  ui/                 — small shadcn-style primitives (Button, Card, Input, …)
  proposal-pdf.tsx    — react-pdf document used for the PDF download
  proposal-preview.tsx — on-screen proposal preview (shared by editor + public view)
app/api/
  analyze-plans/      — Claude vision endpoint that extracts project data + suggested line items
  ask-plans/          — Claude Q&A endpoint for the plan-chat widget
lib/
  supabase/           — browser, server, and middleware clients (using @supabase/ssr)
  rates.ts            — default LA County trade rates + applyRates() helper
  types.ts            — typed models for profiles / estimates / line items
  utils.ts            — cn(), formatCurrency(), formatDate()
middleware.ts         — gates /dashboard and /estimate behind auth
supabase/schema.sql   — database schema, policies, RPCs, and storage buckets
```

## Production build

```bash
npm run build
npm start
```

## Notes

- "Analyze Plans" sends each uploaded plan (image or PDF, base64-encoded) to Claude (`claude-sonnet-4-20250514`) via `app/api/analyze-plans/route.ts`. Claude returns structured JSON (project type, rooms, trades, quantities, key specs); the API route then prices the quantities with rates from `lib/rates.ts` and returns suggested line items the user can edit before creating the estimate.
- The plan-chat widget on `/estimate/[id]` posts to `app/api/ask-plans/route.ts`, which forwards the question and plan files to Claude for a free-form answer.
- Default trade rates live in `lib/rates.ts` (LA County baseline). Edit them there to change the seeded prices for every new estimate; users can still override per-row in the editor.
- The public proposal endpoint reads through a `SECURITY DEFINER` RPC so anonymous clients never get blanket SELECT on `estimates` — only the row matching the share token is returned.
- Plan uploads are stored in the `plans` bucket under a folder named after the user's UUID; storage policies enforce that users can only write into their own folder.
# Trigger rebuild Mon Apr 27 12:50:17 UTC 2026
