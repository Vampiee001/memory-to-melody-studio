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

## Full Arabic Singer providers

### Mureka API (implemented)
- Server env only: `MUREKA_API_KEY` (optional `MUREKA_MODEL`, default `auto`). Never put the key in Git or browser code.
- Get a key at platform.mureka.ai, add prepaid balance (trial top-up about $10 once; lyrics-to-song about $0.045/song on V9, $0.15 on V9.5 — research 2026-12-25).
- Flow in code: `POST api.mureka.ai/v1/song/generate` with Arabic lyrics + Khaleeji/Arabic Pop/Oud style prompt + male/female vocal, poll `GET /v1/song/query/{task_id}`, play/download returned URL. Auth required in app so the balance cannot be spent anonymously.
- Honest limit: Arabic is not in Mureka's published lyric-language list yet. Test one Arabic song after adding the key and listen before advertising live Arabic singing. Guide vocal remains the fallback.

### ACE-Step 1.5 self-host alternative
- Open-source (MIT) music model, 50+ languages including Arabic, lyrics + style prompt, can run on your own server with no per-song API cost.
- Needs a GPU server (roughly 12-24 GB VRAM for comfortable full-song generation; CPU is far too slow) plus storage for model weights, and you operate/maintain it.
- Later option if song volume grows: host ACE-Step on a rented GPU box, expose a private API, add an adapter beside `src/lib/mureka.ts` with the same input/output shape.
