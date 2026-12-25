# MemoryMelody — your own website (no Lovable needed)

Yes: the code lives in GitHub (`Vampiee001/memory-to-melody-studio`). Lovable is only
one host/editor. Spark fixes things by editing code and pushing to GitHub; your host
auto-deploys every push. You own the domain, data (Supabase) and payments (Stripe).

## Recommended free host: Cloudflare (app already builds for it)
Build output is a Cloudflare Worker (`.output/`, nitro cloudflare preset).
1. Create free account at cloudflare.com → Workers & Pages → Create → Connect to Git.
2. Pick repo `memory-to-melody-studio`, build command `npm run build`,
   deploy command `npx wrangler --cwd .output deploy` (or connect the repo and let
   Cloudflare detect the wrangler config generated in `.output`).
3. Add env vars (names only here; values in Cloudflare dashboard, never in Git):
   `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`,
   `VITE_SUPABASE_PUBLISHABLE_KEY`, `LOVABLE_API_KEY` (AI gateway, replaceable),
   later `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.
4. You get `memory-to-melody.<your-subdomain>.workers.dev` free.
5. Custom domain later: buy e.g. `memorymelody.com`, Cloudflare → Custom Domains → add.
   Free HTTPS included.

## Alternative: Render
`render.yaml` is included. Note: current build targets Cloudflare; for Render the
nitro preset must switch to node-server first — ask Spark before using Render.
Render starter is about US$7/month; Cloudflare free tier is enough to start.

## How Spark fixes/updates it
You tell Spark in chat → Spark edits code → tests → pushes GitHub → Cloudflare/Render
auto-deploys in minutes. No Lovable publish tap needed once your own host is connected.
Keep Lovable only if you like its visual editor; it is not required.

## Backend still to connect (honest status)
- Credits/referrals: local demo ledger in browser today; database schema ready in
  `supabase/migrations/20261225233000_referrals_credits.sql` (apply in Supabase SQL editor).
- Payments: pricing page live, Stripe checkout coming soon — needs Mark's Stripe account.
- Rotate Supabase keys that were in old committed `.env` history before public launch.
