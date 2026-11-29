# Shiicho Kinetic Yield Vaults

<img src="web/public/shiicho-mark.png" alt="Shiicho dotted logo" width="240" />

**Turn everyday discipline into an on-chain commitment.** Shiicho is a mobile-first Solana Devnet prototype for students, runners, and gym-goers. Lock test SOL into a challenge vault, complete a browser sensor check to reclaim your stake plus an available bonus, or contribute a 20% failure penalty to the shared pool.

- **Live app:** [shiicho.vercel.app](https://shiicho.vercel.app)
- **Public source:** [github.com/adel-kd/shiicho](https://github.com/adel-kd/shiicho)
- **Demo video:** [Shiicho Demo — 1 minute 34 seconds](https://youtu.be/4YI7bG-mjFw), under three minutes; duration checked in the YouTube player.
- **Network:** Solana **Devnet**. Test SOL has no mainnet value.
- **Deployed program ID:** `2ZcGRUi3EJW1oxs92cMd6gYTnGqD1akd5aZrtzgShtKv`
- **Program Explorer:** [View the deployed program](https://explorer.solana.com/address/2ZcGRUi3EJW1oxs92cMd6gYTnGqD1akd5aZrtzgShtKv?cluster=devnet)

## Problem and proposed solution

Studying consistently, exercising, waking up on time, and staying off a phone are everyday goals with weak immediate accountability. Ordinary habit trackers record intentions; Shiicho makes a small commitment visible and gives each settlement a public receipt.

A user chooses a task, duration and stake. A program-owned vault escrows the stake. Browser sensors collect local evidence, coaching helps the user stay engaged, and the wallet submits a settlement. Failed commitments fund the PenaltyPool; completed commitments can receive a bonus from that pool. A social feed, comments, route maps, and optional live study rooms add encouragement. The prototype demonstrates this loop on Devnet; it does not provide trusted proof of physical activity.

## Working features

- Google OAuth and email/password sign-up/sign-in through Supabase, sign-out, editable private name/bio, Google profile photos, and initials for email accounts. Email confirmation is required for new email accounts.
- A browser-generated Devnet wallet persisted locally, optional Phantom connection, selected-wallet balances, funding guidance, and Devnet transfers.
- Five deployed challenge types: Deep Study, Outdoor Run, Morning Wake-Up, Home Workout, and Meetup. Phone-focus is a sixth UI option using the study type with camera verification disabled.
- A 30-second demo timer, live verification checks, browser voice coaching with an ElevenLabs server integration/fallback, screen wake lock, and sensor resume/retry.
- Stake creation, completion with up to 10% pool-funded bonus, and failure with a 20% penalty. Bonuses are capped by available pool funds; they are not guaranteed yield.
- A proof explorer with Devnet Explorer links, on-chain hashes, a verified transaction indexer, retry queue, Realtime leaderboard, and live pool balance.
- Persistent signed-in likes/comments, removal of your own comments, share links, illustrative achievement cards, actual active-vault stake totals, and indexed completion/yield totals.
- Leaflet/OpenStreetMap running routes. Active GPS routes stay local; fictional demo routes are explicitly labeled.
- Opt-in WebRTC study-camera rooms with private preview, video-only peer streaming, wallet ownership signatures, verified linked-stake snapshots, and recipient-restricted signaling. Four-viewer prototype limit; no video recording.
- Twelve fictional demo profiles/posts stored in Supabase with sample portrait assets. These never create fake authentication users, transactions, proof hashes, or leaderboard earnings.

**Unavailable / coming soon:** Facebook and Apple login are disabled placeholders captioned “Unavailable for now—try Google.” Native app blocking, emergency exceptions, true timer pause, verified peer proximity, trusted activity verification, and the 48 additional catalog tasks are not implemented. Two-device streaming and physical-phone sensor acceptance testing remain outstanding.

## Why Solana? Why Solana loves it

Solana holds the commitment escrow, executes the penalty/bonus rules, and publishes settlement receipts that any explorer can inspect. Each normal session creates a vault transaction and a settlement transaction, making transaction cost and confirmation experience relevant to frequent daily use. PDAs make vault ownership and the shared pool deterministic without an application-controlled escrow private key.

- **Mass onboarding:** The product is designed to bring everyday students and gym-goers onto Solana, reaching beyond crypto traders. Google/email identity and a built-in Devnet wallet let judges try the prototype before installing a wallet.
- **High daily transactions:** At **100,000 daily users**, each completing **one session per day**, stake + settle equals **200,000 transactions daily**, or **6 million transactions in a 30-day month**. Pool initialization and other interactions could add more. This is a usage projection, not current traction or measured transaction volume.
- **TVL growth potential:** Thousands of users locking stakes for study and gym goals could grow funds held in Solana program escrow. Actual TVL is the concurrent outstanding locked balance, not the sum of repeated deposits. This Devnet demo has no economic TVL and is not integrated with an external DeFi yield protocol.

## Solana integration and transaction evidence

The deployed program contains three instructions:

1. `initialize_pool`: creates the global PenaltyPool PDA using `[b"penalty_pool"]`.
2. `create_kinetic_vault(vault_id, amount, duration_sec, challenge_type)`: creates an owner-scoped vault using `[b"vault", user_pubkey, vault_id_le_bytes]`, transfers the stake into it, and records the amount, task type, end timestamp and Active status.
3. `settle_kinetic_vault(passed, telemetry_hash)`: requires the owner signer and an Active vault. Completion stores the 32-byte hash and returns principal plus a bonus of up to 10%, limited by the pool's spendable balance. Failure records Slashed, contributes 20% to the pool, and returns 80%. An already-settled vault cannot settle again. Rent reserves are excluded from spendable bonuses.

**On-chain:** PDA account data, escrowed lamports, status transitions, successful telemetry hashes, penalty transfers, and bonus payouts. **Off-chain:** authentication, task timers, raw sensors/camera processing, voice, comments, live video signaling, and the Supabase searchable index. A hash commits to submitted bytes; it does not independently verify the underlying activity. The current program trusts the owner's pass flag and does not enforce its stored end timestamp.

Both transactions below were rechecked on November 29, 2026: the Devnet RPC reports **finalized** with `err: null`. “Slashed” is an intentional successful program execution, not a failed transaction.

- **Completed vault:** 0.001 SOL principal, 0.0001 SOL bonus. [View successful completion](https://explorer.solana.com/tx/231gZDTubXrkTkfnoiZGRq7HzNniXCK3tjbWXWNEjReUBjwQFB8xEKKyFKiK9XBEh6zt4JBdHDCuRvTKNijHAgPZ?cluster=devnet). Signature: `231gZDTubXrkTkfnoiZGRq7HzNniXCK3tjbWXWNEjReUBjwQFB8xEKKyFKiK9XBEh6zt4JBdHDCuRvTKNijHAgPZ`.
- **Penalty settlement:** 0.001 SOL stake, 0.0002 SOL penalty, 0.0008 SOL principal returned. [View successful slash settlement](https://explorer.solana.com/tx/5xxqboc58NSd6wqSy4Q5QAT7mqtPZ8EnMeDaYEYzfgZv6WajQK1sk8bzSbomqjShL1bJNwoQTim6GTgZGugF64h8?cluster=devnet). Signature: `5xxqboc58NSd6wqSy4Q5QAT7mqtPZ8EnMeDaYEYzfgZv6WajQK1sk8bzSbomqjShL1bJNwoQTim6GTgZGugF64h8`.

Phantom keeps its own keys and asks the user to sign each transaction. Mobile users can use Phantom's in-app browser. The optional burner key stays in this browser's localStorage. Google/email identity and wallet ownership remain independent; live-room creation additionally verifies a wallet signature. Active-vault records are scoped by wallet address.

## Workflow and architecture


```mermaid
flowchart LR
 Browser[Mobile browser and burner wallet] --> Sensors[Motion / camera / GPS]
 Sensors --> Hash[Local SHA-256 telemetry hash]
 Hash --> Program[Anchor program on Solana Devnet]
 Program --> Vault[KineticVault PDA]
 Program --> Pool[PenaltyPool PDA]
 Browser --> Speech[Next.js /api/speak]
 Speech --> ElevenLabs[ElevenLabs TTS]
 Browser --> Fallback[Browser speech fallback]
 Browser --> Index[Next.js /api/proofs]
 Index --> RPC[Confirm and inspect Devnet transaction]
 Index --> DB[(Supabase Postgres)]
 DB --> Realtime[Supabase Realtime]
 Realtime --> Explorer[Proof explorer and yield leaderboard]
 Pool --> Subscription[Solana account subscription]
 Subscription --> Browser
```

```mermaid
sequenceDiagram
 participant B as Browser
 participant S as Solana Devnet
 participant A as Proof API
 participant D as Supabase
 B->>S: settle_kinetic_vault(passed, hash)
 S-->>B: Confirmed signature
 B->>B: Persist signature in retry queue
 B->>A: POST signature
 A->>S: Read successful settlement and vault
 A->>D: Insert verified proof, unique signature
 D->>D: Trigger increments leaderboard for completion
 D-->>B: Realtime proof and leaderboard updates
 S-->>B: Pool account balance update
```

## Technology stack and repository

- Frontend: Next.js 15 App Router, React 19, TypeScript, Tailwind/CSS; Vercel HTTPS hosting.
- Chain: Rust, Anchor program 0.30.1, Solana Web3.js; web client Anchor 0.29 intentionally consumes the supplied legacy IDL.
- Backend: Next.js route handlers, Supabase Auth/Postgres/RLS/Realtime; no public service-role key.
- Device APIs: orientation, motion, GPS, camera/canvas, Web Crypto SHA-256, vibration, wake lock, speech synthesis and WebRTC.
- Maps: Leaflet and OpenStreetMap tiles. Speech: ElevenLabs REST endpoint with browser fallback.
- `programs/shiicho/src/lib.rs`: supplied updated program; `target/idl/shiicho.json`: committed public IDL.
- `web/`: app, server routes, components and verification tests. `tests/shiicho.ts`: Anchor TypeScript tests.
- `supabase/schema.sql`, `community.sql`, `social.sql`: proof, profile/demo, and social/live schemas.

## Installation and local setup

Use Node.js 22.18+ or 24 for the verification test's native TypeScript stripping. The web clean install and production build were checked with Node **24.16.0** on November 29, 2026.

```bash
cd web
npm ci
cp .env.example .env.local
# Fill .env.local with your own Supabase and optional service settings.
npm run dev
```

Open `http://localhost:3000`. On another phone, use an HTTPS deployment: insecure LAN HTTP does not provide the required camera/sensor context. The burner wallet works without sign-in; social writes require an authenticated account.

Create your own Supabase project, then run these SQL files **in order** in its SQL Editor:

1. `supabase/schema.sql`
2. `supabase/community.sql`
3. `supabase/social.sql`

These files configure public reads for proof/demo/social data, owner-only real profiles, signed-in own-user social writes, and participant-only live signaling. They enable the relevant Realtime publications. `community.sql` idempotently seeds the twelve fictional stories; no Supabase Storage bucket is required. `node web/scripts/seed-community.cjs` can also rerun the demo seed using a server key.

Environment variables (copy `web/.env.example`; never commit values):

- `NEXT_PUBLIC_SOLANA_RPC_URL`: Devnet HTTP RPC with WebSocket support; defaults to the public Devnet endpoint.
- `NEXT_PUBLIC_SUPABASE_URL`: your project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: public client key; RLS protects database access.
- `SUPABASE_SERVICE_ROLE_KEY`: **server-only** proof indexing and live-room creation.
- `ELEVENLABS_API_KEY`: optional **server-only** speech key; missing key/API failure falls back to browser speech.
- `NEXT_PUBLIC_OSM_TILE_URL`: optional tile URL; defaults to OSM standard tiles.
- `STUN_URL`: optional WebRTC STUN service override.
- `TURN_URL`, `TURN_SHARED_SECRET`: optional **server-only** coturn REST-compatible relay settings. Some restrictive networks require TURN. Authenticated clients receive one-hour relay credentials; TURN hosting is not supplied.

### Authentication setup

Enable **Email** and **Google** in Supabase Authentication providers. Email sign-up uses `signUp`, sign-in uses `signInWithPassword`, and new users must follow the confirmation email before signing in. Supabase currently has email confirmation enabled. Configure production SMTP for reliable delivery beyond Supabase's built-in mail limits; actual confirmation email delivery has not been tested in this update. Passwords are handled by Supabase Auth and are not stored in app profile tables or browser storage. See [Supabase password authentication](https://supabase.com/docs/guides/auth/passwords).

Set Supabase Site URL to `https://shiicho.vercel.app` and allow that exact redirect plus `http://localhost:3000` for development; use your own URLs when forking. For Google, use a Web OAuth client with authorized redirect URI `https://nufnahlabkxusjquszkp.supabase.co/auth/v1/callback` and JavaScript origin `https://shiicho.vercel.app` for this deployment. Keep the Google client secret in Supabase provider settings. Do not configure Facebook/Apple: the UI deliberately shows them as unavailable placeholders.

### Program development

The web app can use the existing deployment without compiling Rust. To rebuild the program, install compatible Solana/Anchor tooling separately, use the root dependencies, and supply your own Devnet wallet/program deployment keypair. Do not generate a replacement keypair and expect it to match the existing program ID.

```bash
# From the repository root, with compatible Anchor/Solana tooling installed:
npm install
anchor build
# Run the test suite against a local validator, not the shared Devnet pool:
anchor test --provider.cluster localnet
```

`Anchor.toml` defaults to Devnet. A local validator/program deployment is required for isolated Anchor tests; the shared pool cannot be initialized repeatedly. The Rust build/test commands were not rerun as part of this authentication/documentation update. Local web build and real Devnet transaction evidence are reported separately below.

## Testing and judge walkthrough

```bash
cd web
npm run build
cd ..
node --experimental-strip-types web/scripts/verification.test.mjs
node --experimental-strip-types web/scripts/transfers.test.mjs
# Optional server-key integration check; creates/removes only its disposable user:
SHIICHO_AUTH_SMOKE_TEST=1 node web/scripts/auth-smoke.cjs
```

Validation includes clean `npm ci`, TypeScript/production build, seven sensor-evidence tests, real finalized Devnet completion/slash transactions, and database tests for social ownership, comment identity, private signaling and immutable live-room wallet metadata. The email smoke check tests invalid-password rejection, confirmed-user login, profile persistence/RLS and sign-out without sending email; it does not test inbox delivery. Physical-phone sensors, Phantom approvals, and two-device streaming need user/device acceptance testing. Dependency audit advisories remain and need review before production use.

Quick judge path:

1. Open the live HTTPS app. In Wallet, use the demo wallet or connect Phantom on Devnet; sign in with Google or create/confirm an email account for social features.
2. Fund the displayed selected wallet through the official faucet or a Devnet transfer. If PenaltyPool is absent, initialize it once.
3. Select a task and the 30-second demo option, set a small stake, allow the required device permissions, and create a vault.
4. Watch the evidence checklist. Check in when all required evidence passes, or explicitly choose the 20% slash demo. Unsupported sensors do not silently pass.
5. Inspect the Explorer receipt, proof hash, pool change, history and leaderboard. **Retry sync** can index a confirmed settlement after a temporary database failure.
6. Try a like/comment on a labeled demo story or real receipt; view an OSM route. For live study, choose **Preview my study camera → Go live** and join from a second signed-in account/device.

The indexer accepts transaction signatures, verifies the confirmed program instruction/signer/vault, derives actual payout values, and inserts each signature once. Pending signatures persist locally for retry. The global feed shows the latest 50 indexed settlements, history the selected wallet's latest 100, and the leaderboard its top 20 wallets. Indexed totals are not a historical chain-wide backfill. Pool display includes rent reserves; spendable bonuses do not.

## Business model — proposed, not implemented

The prototype charges no platform fee and has no subscription revenue. Potential future revenue is optional premium coaching/analytics subscriptions, sponsored community challenges, and institution/team accountability tools. Any fee or sponsorship arrangement would need clear user consent and a separate implementation. Penalties currently fund the pool rather than platform revenue. Pool-funded bonuses depend on available balance and cannot be marketed as a fixed investment return.

## Verification, funding and known limitations


Every active session shows required evidence and failing checks. Successful check-in requires all applicable checks:

- Study: real recent orientation readings, tilt under 25°, and a fresh non-dark back-camera signature if camera verification is enabled. Phone-focus also checks page-background interruptions and intentionally disables camera.
- Run: fresh GPS with accuracy within 50m, speed 6–15 km/h, at least six impacts in the recent five-second window with cadence 1–3.5Hz, recent motion, and the distance goal. Demo mode waives distance only.
- Wake-up: fresh front-camera frames, luminance increase of at least 12 or 15% of baseline, and recent motion. Normal mode also respects the configured wake-up check-in time.
- Workout: fresh usable front-camera frames and the requested number of estimated full vertical movement cycles. This is a luminance-centroid heuristic, not pose recognition or reliable form assessment.
- Meetup: fresh accurate GPS and a fresh absolute/magnetic compass reading. This does not establish that another person is present.

Seven automated verification tests cover valid evidence and rejection of missing/stale sensors, shaking without valid GPS, demo distance rules, insufficient wake-up light/motion, incomplete reps, and missing compass. Run `node --experimental-strip-types web/scripts/verification.test.mjs` with a recent Node version. Physical-device acceptance testing remains required. These client checks can be bypassed by a modified client: the deployed contract trusts the owner-provided pass flag and proof hash. No trusted oracle has been added.

**Wallet → Add Devnet SOL** offers a one-tap RPC request, copying the exact selected address, and the official [Solana faucet](https://faucet.solana.com). On November 29, 2026 the public `api.devnet.solana.com` RPC returned HTTP/JSON-RPC 410: “The RPC faucet is closed on this cluster.” The UI displays that cause and the external faucet path; it cannot reopen the provider's faucet or bypass its CAPTCHA. You can also transfer existing Devnet SOL from Phantom to the displayed wallet address. Automatic airdrop availability depends on the configured RPC provider.

Additional boundaries:

- This is a **website prototype** for a planned native mobile app. Browsers cannot block other apps, inspect calls/messages, grant OS emergency exemptions, guarantee background sensors, or pause an existing on-chain vault. Native controls need platform entitlements; trusted verification also needs a revised protocol/contract.
- Workout counting is a luminance-centroid movement heuristic, not pose/form recognition. GPS and compass do not establish peer proximity. The deployed contract accepts an owner-provided pass flag, so modified clients can bypass browser checks.
- Local verification frames are cleared after canvas processing. Optional live rooms separately stream video only after explicit opt-in; no video recording is stored. Public room metadata includes name/photo/wallet/title/linked stake. Peer signaling contains network metadata and is removed on room closure or after 15 minutes when cleanup runs. Default STUN may be insufficient without TURN.
- OSM receives requested map areas and connection metadata; running coordinates are not stored in Supabase. Follow the [OSM tile policy](https://operations.osmfoundation.org/policies/tiles/) and choose a suitable provider at scale. See [WebRTC protocols](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Protocols) for relay requirements.
- Camera/sensor permission, HTTPS, light, GPS accuracy and hardware support affect verification. Returning to a restored vault may require **Enable / resume sensors**. Voice mute does not pause the chain timer. ElevenLabs needs a key with TTS permissions and available quota; browser speech is the fallback.
- Burner keys are accessible to scripts on the same origin. Keep access to wallets with active vaults before clearing browser storage. Use Devnet only. Supabase publicly exposes receipts, wallets, stakes, yields, hashes, likes and comments; real profile rows remain owner-only.

## Future roadmap

- Validate each challenge on physical iOS/Android devices; test two-device streaming across networks and provision TURN/production SMTP.
- Build the native mobile app for reliable sensor processing and platform-supported focus controls.
- Design trusted verifier attestations, anti-replay protections and contract-enforced timing before any real-fund rollout; independently audit the program.
- Add genuine peer proximity, group accountability, better pose-based rep detection and the 48 visibly **Coming soon** subtasks.
- Add Facebook/Apple authentication only after provider setup; assess premium coaching and institution pilots without promising fixed returns.

## Team and contributions

We built this project collaboratively as a four-person full-stack engineering team, dividing architecture, implementation, testing, and deployment equally across all members:

| Member | Role | Key Responsibilities |
| :--- | :--- | :--- |
| **Adel Kedir**<br>[@adel-kd](https://github.com/adel-kd) | Team Lead & Full-Stack Developer | System architecture, core integration, challenge requirement alignment, and CI/CD deployment setup. |
| **Frezer Negera**<br>[@frey-hash](https://github.com/frey-hash) | Full-Stack Developer | Frontend UI components, responsive layouts, client-side state management, and user flow testing. |
| **Yosef Hassabe**<br>[@jossyjo655-code](https://github.com/jossyjo655-code) | Full-Stack Developer | Backend REST API endpoints, database schema design, authentication logic, and server-side validation. |
| **Temesgen Wondimu**<br>[@temexblack-maker](https://github.com/temexblack-maker) | Full-Stack Developer | Core feature modules, third-party service integrations, end-to-end QA testing, and technical documentation. |

> **Development Workflow:** AI coding assistants (including Codex) were used across the team to accelerate prototyping, refactoring, and documentation.

## License and acknowledgments

No repository license has been selected yet. The source is publicly accessible, but a public repository alone does not grant an open-source license. License choice remains an owner action before claiming open-source licensing.

Built with Solana, Anchor, Next.js/React, Supabase, Leaflet/OpenStreetMap, Phantom, ElevenLabs and browser APIs; their respective licenses and service terms apply. Dotted Shiicho branding/design references were supplied by the project owner. Demo portraits are sample assets from Random User (`randomuser.me`); names and stories are fictional and do not identify the people pictured. OpenStreetMap attribution remains visible on maps.

## Submission readiness

This checklist follows the supplied screenshots; it is not a claim that the screenshots contain the complete official hackathon rules.

- [x] Clear project description, problem and proposed solution.
- [x] Public GitHub repository linked (public status checked).
- [x] Deployed Solana program ID and Devnet network included.
- [x] Program and transaction Explorer links included.
- [x] Successful finalized on-chain transaction evidence documented.
- [x] Workflow/architecture diagrams included.
- [x] Local web clean installation and build tested.
- [x] Live app linked and checked.
- [x] Demo video linked; **1:34**, below three minutes.
- [x] Working features, planned features and test limits separated.
- [x] Proposed business model and roadmap explained.
- [x] All four members of the submitted Dev3pack team are listed.
- [x] Secrets use ignored environment files/server-only variables; no private keys or seed phrases belong in this repository.
- [ ] Choose and add a source-code license if open-source licensing is required.
- [ ] Complete the hackathon submission form — status not supplied.
- [ ] Receive/save submission confirmation — status not supplied.

Never paste API secrets, wallet private keys or seed phrases into the README, issues, or demo video. Public transaction signatures and program addresses are safe evidence; server credentials are not.

## Direct Devnet funding and withdrawal receipts

Wallet → Add Devnet SOL → **Use Phantom directly** selects Phantom's existing Devnet balance for challenges; no address copy or deposit is needed. **Fund demo wallet from Phantom** constructs a transfer to this browser's demo address automatically. Phantom asks the user to approve it. Both require Phantom's extension or mobile in-app browser; funding transfers existing test SOL rather than creating faucet funds.

Withdrawals reject the selected wallet as its own recipient and validate decimal precision, available SOL and the estimated fee before signing. A submitted signature is saved as pending before broadcast; it becomes confirmed only after successful on-chain confirmation. Ambiguous submissions can be checked from Wallet transfers instead of automatically issuing another payment. Wallet balances subscribe to the selected account, refresh independently of pool queries, and use a minimum RPC context slot after confirmation to avoid showing a pre-transfer snapshot. Balances show nine decimals so small transfers/fees are visible. Local transfer receipts are separate from Supabase challenge proofs and are not an exhaustive chain history.

Eight transfer regression tests cover same-wallet rejection, exact lamport parsing, signed debit/credit plus fees against an in-memory RPC ledger, insufficient funds, altered transaction rejection, interrupted confirmation, on-chain errors, and expiration. These tests do not move funds or substitute for a user-approved Phantom transaction test.
