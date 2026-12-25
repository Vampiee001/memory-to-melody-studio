# MemoryMelody — your own website (100% Lovable-independent)

Lovable credits finished? No problem. All Lovable packages and the Lovable AI
gateway are removed. Songwriting uses your direct `GEMINI_API_KEY` or
`OPENAI_API_KEY` if set, and a built-in offline songwriter if not — development
and the app never stop. Sung music: `MUREKA_API_KEY`. Google sign-in: direct
Supabase Auth. Spark edits code, tests, pushes GitHub; Cloudflare auto-deploys.

## Mark: connect Cloudflare once (about 5 minutes, free)
1. Go to dash.cloudflare.com → Sign up free (email + password).
2. Left menu: **Workers & Pages** → **Create** → **Import a repository**
   (connect GitHub, allow repo `Vampiee001/memory-to-melody-studio`).
3. Build command: `npm run build` · Deploy command: `npx wrangler deploy`
4. Settings → Variables and Secrets → add (values from your Supabase dashboard,
   Settings → API; never send them in chat):
   `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`,
   `VITE_SUPABASE_PUBLISHABLE_KEY`, and when ready `GEMINI_API_KEY`,
   `MUREKA_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.
5. Deploy. You get a free `memory-to-melody.<your-name>.workers.dev` address.
6. Supabase dashboard → Authentication → URL Configuration: add that address
   (and later your domain) to Site URL + Redirect URLs, and enable Google
   provider if you want Google sign-in.
7. Custom domain later: Cloudflare → your Worker → Settings → Domains & Routes.

Every GitHub push then auto-deploys. GitHub Actions also build-checks every
push, and deploys itself if you add `CLOUDFLARE_API_TOKEN` +
`CLOUDFLARE_ACCOUNT_ID` as GitHub repo secrets.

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
