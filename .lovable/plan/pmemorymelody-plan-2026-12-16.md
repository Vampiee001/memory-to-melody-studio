# PMemoryMelody plan

## Goal

Help customers turn personal memories into a song they enjoy, save and share, then earn revenue from optional credits and premium subscriptions. Improve the customer experience before asking customers to pay.

## What the current code confirms

- The roadmap records phone gallery selection, instant upload previews, optional dedication and social sharing guidance as implemented. These need regression testing alongside the rest of the studio.
- The release download prepares a ZIP and offers a download or supported phone sharing action, but its current screen does not show a file-and-metadata preview.
- Account settings load and update display names. Verify persistence and missing-profile handling before deciding on a fix; a successful update message alone does not prove a row changed.
- Management-page text explicitly says payment, subscription and customer-credit tracking are not connected.
- The roadmap still has unchecked portal, account, permission and release tasks. Treat these as verification work, not proof that every feature is absent.

## 1. Make the existing studio dependable

Test the complete signed-in journey on desktop and phone: login, password reset, gallery uploads, dedication, lyrics, audio, artwork, playlists and release downloads. Fix failures and reconcile the roadmap with verified results.

Verify owner access for the verified creator account, permanent premium access, administrator task permissions and display-name persistence. Keep password selection private within the app.

Acceptance: a customer can resume a saved project; failed uploads or generation offer useful retry actions; unavailable services are clearly identified; private files and management controls remain protected.

## 2. Improve song quality and customer confidence

Improve music prompts using the selected mood, genre, language, vocal preference, song length and the customer's story. Let customers review and edit lyrics before generating audio, then listen before downloading.

Add practical feedback choices such as “vocals unclear,” “wrong mood” and “lyrics need changes.” Measure successful audio completions, failed attempts and customer satisfaction so improvements follow real results.

Only offer mastering, two-take comparisons or longer audio when the connected service genuinely supports them. Do not label an unchanged recording as mastered, promise a loudness target without measurement, or imply paid access automatically clears commercial rights.

Acceptance: customers know what they will generate, can hear the real result, and see honest errors rather than simulated completion.

## 3. Finish release preview and sharing

Add a preview before the existing download showing actual included files, song and artist details, lyrics and release metadata. Clearly identify missing audio or artwork and distinguish original audio from genuinely mastered audio.

Keep the package prepared before the save/share tap for supported mobile sharing. Verify that changed metadata refreshes both the preview and the ZIP.

Keep two release paths clear:

- Spotify and music-catalog delivery through a chosen distributor, with final customer confirmation.
- Direct uploads to suitable platforms, with practical guidance and official links.

Show YouTube's need for a video file and distinguish social posts from music-catalog delivery. Preserve the Bandcamp AI-content restriction warning. Do not add automatic uploads until an authorized integration can confirm delivery.

Acceptance: preview matches the downloaded ZIP; exporting is never recorded as distributor submission or a live Spotify release.

## 4. Establish a profitable free and paid model

Use the agreed direction:

- Two free songs per day.
- Free lyrics generation and rewriting.
- Longer songs cost more credits.
- One-time credit packs.
- Weekly, monthly and yearly premium subscriptions, with the largest discount on yearly plans.
- Permanent premium access for the verified creator account.
- Failed generation must not consume credits.

Before enforcing allowances, measure the real cost of lyrics, audio, artwork, storage and payment fees. Check whether two free songs per day is financially sustainable. Define which song lengths and artwork are included in the free allowance and each paid plan.

Confirm prices, credit quantities, daily reset policy, premium benefits and failed-generation handling before activating charges. Previously suggested prices are examples, not approved prices.

## 5. Connect payments and enforce entitlements

Run the payment-provider eligibility check for the actual product and seller country. Recommend one suitable Lovable Payments provider and obtain approval before enabling it.

Start in test mode, create the approved products and prices, then connect checkout, payment confirmation, subscription changes and customer balances. Display remaining free songs, credits and subscription status clearly.

Verify successful payments, canceled checkout, duplicate notifications, renewals, cancellations and refunds. Accept live payments only after the provider's verification or account-claim requirements are satisfied.

Acceptance: payment confirmations grant exactly the purchased access once; simultaneous song requests cannot bypass allowances; failures do not spend customer credits.

## 6. Add referrals, then rewarded ads

Agree on what earns a reward before implementing referrals: sharing alone or a qualifying friend's signup. Recommend a verified qualifying signup rather than rewarding an unverifiable share tap.

Define reward size, caps and self-referral protection. Keep referral balances separate from unverifiable social sharing actions.

Add rewarded ads later, after selecting an ad network and confirming its policies and reward verification. Until then, never show an ad reward as available.

## 7. Launch and monitor

Run the full customer and owner checks again, review privacy and AI-rights notices, then publish the verified version. Monitor completed audio renders each week, generation failures, customer feedback, payment conversion and cost per completed song.

## Technical details

- Preserve the existing TanStack Start app and Lovable Cloud storage, authentication and server-side permissions.
- Verify live rows and access policies before altering profiles or owner permissions; make only necessary schema changes.
- Keep creation and distributor credentials server-side behind the existing adapters. Consult the current AI Gateway SDK guide before changing model calls.
- Store balances, entitlements, payment records and referral rewards in protected Lovable Cloud tables, not browser storage.
- Use transactional allowance reservations and idempotent settlement so concurrent requests cannot overspend. Release reservations on failure; deduct only for successful generation.
- Verify payment webhook signatures and process each event idempotently.
- Add focused tests for allowance, billing, referral and permission rules; test signed-in mobile behavior and downloads in the running app.

## Decisions held for later

Final prices and credit quantities, seller country and payment-provider approval, exact free/premium inclusions, referral qualifying event and reward, and external mastering/distributor access. These do not block the studio and release improvements.

## Recommended starting point

Complete phases 1–3 first: make the current experience dependable, improve real music quality and finish release preview. Then establish the costs and approved prices before turning on payments.