# Shiicho Kinetic Yield Vaults

A mobile-first Devnet commitment app built with Next.js App Router, TypeScript, Tailwind, Anchor, Solana Web3.js, and Supabase. Commit SOL to a sensor challenge, complete it for principal plus up to 10% yield, or slash 20% into the community pool.

**Solana Devnet Program ID:** `2ZcGRUi3EJW1oxs92cMd6gYTnGqD1akd5aZrtzgShtKv`

[View program on Solana Explorer](https://explorer.solana.com/address/2ZcGRUi3EJW1oxs92cMd6gYTnGqD1akd5aZrtzgShtKv?cluster=devnet)

## Architecture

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

## Local setup

1. Run `cd web && npm install`.
2. Copy `web/.env.example` to `web/.env.local` and fill in the values below.
3. Run the SQL in `supabase/schema.sql` using your Supabase project's SQL Editor.
4. Run `npm run dev` from `web/`.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SOLANA_RPC_URL` | Devnet RPC HTTP endpoint; public Devnet is the fallback. Use a provider supporting account WebSocket subscriptions. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public client key for read-only queries and Realtime |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key for the verified proof indexer; never expose it to the browser |
| `ELEVENLABS_API_KEY` | Optional server-only speech key; browser speech is the fallback |

The schema creates `verifiable_proofs` and `yield_leaderboard`, enables read-only public RLS policies and Realtime publication, and maintains rankings through an insert trigger. A unique transaction signature makes retries idempotent. Anonymous clients cannot insert arbitrary payout claims. The server fetches the confirmed transaction, checks the program settlement instruction and signer, decodes the program-owned vault, and derives earned yield from the transaction's pool balance delta. Indexing failures leave the successful chain settlement intact and retain the signature locally for **Retry sync**. Pending signatures are also retried when the explorer mounts. Keep the server RPC on Devnet.

The explorer displays the latest 50 indexed settlements and top 20 wallets, with a 30-second query fallback if Realtime disconnects. Pool balances stream directly from Solana with periodic RPC refreshes. Pool display includes rent reserves; the contract excludes those reserves from spendable yield. The leaderboard covers indexed app settlements, not a historical chain-wide backfill.

## Vercel HTTPS deployment

1. Import this repository into Vercel and set **Root Directory** to `web` and framework to **Next.js**.
2. Enable inclusion of files outside the root directory: the app imports `target/idl/shiicho.json` from the repository root.
3. Add the environment variables above to the intended Vercel environments. Keep service-role and ElevenLabs keys server-only.
4. Run `npm run build` locally, then deploy. Vercel supplies HTTPS, required by camera, GPS, Web Crypto, and mobile sensor APIs.
5. Open the HTTPS deployment, generate the burner wallet automatically, request Devnet SOL, initialize the pool if needed, and create a vault. Complete or slash it and inspect the transaction and live proof record.

Devnet faucets may rate limit requests. Mobile Safari requires explicit sensor permission; use **Enable / resume sensors** after restoring an active vault. Camera frames remain local and are cleared immediately; only a hash is recorded. No Supabase storage bucket is needed.

## Program and IDL

`programs/shiicho/src/lib.rs` contains the supplied updated Rust program. `target/idl/shiicho.json` contains its supplied legacy IDL. The web client intentionally uses Anchor 0.29 for that IDL format. Build and deploy the program with an appropriate Anchor/Solana toolchain and a program keypair matching the ID above; the frontend does not deploy the contract.

## Demo limitations

Use Devnet funds only. Burner secret keys persist in localStorage and are accessible to scripts on the same origin. Sensor checks are experimental browser heuristics; a hash commits to bytes, not verified physical activity. The current contract accepts an owner-provided pass flag and does not enforce the timer deadline. Meetup collects location and heading without proving another person is nearby. Failed settlements record a zero telemetry hash. Supabase stores wallet addresses, transaction signatures, stakes, earned yields, challenge types and proof hashes publicly; raw camera frames and GPS coordinates are not uploaded. A trusted verifier protocol is needed before real funds are used.

## Google sign-in and Phantom

The account section uses Supabase Google OAuth and supports sign-out. Enable Google in Supabase Authentication → Sign In / Providers using a Google OAuth **Web application** client. Register `https://nufnahlabkxusjquszkp.supabase.co/auth/v1/callback` as its authorized redirect URI and `https://shiicho.vercel.app` as an authorized JavaScript origin. Set Supabase's Site URL to `https://shiicho.vercel.app` and allow that exact redirect URL (plus `http://localhost:3000` for development). The Google client secret belongs in Supabase's provider settings, not in a `NEXT_PUBLIC_` variable. If the Google app is in Testing, add judge emails as test users or publish the consent configuration before the demo.

Phantom uses its injected Solana provider on desktop extensions and the Phantom mobile in-app browser. Connecting only selects the public wallet; each transaction is explicitly signed in Phantom and submitted to Devnet by the app. The demo wallet remains available without login. Google identity and wallet ownership are independent; a connected address is not a cryptographically linked Supabase identity. Active vault records are scoped by wallet address, so switching wallets restores that wallet's own vault. Existing burner vault records migrate to the scoped format.

## Reference-based dashboard

The interface follows the supplied desktop and mobile references: Feed with activity filtering, a task sheet, per-task setup, live sessions, Wallet, History, and Community. Desktop uses a sidebar and contextual pool/reward rail; mobile uses bottom navigation. The supplied dotted Shiicho logo is included locally.

Running records an ephemeral local GPS route and distance; normal mode checks the chosen distance as well as speed and heel strikes. Workout rounds multiply the rep target and duration. Wake-up setup derives the vault duration from the next selected time plus the check-in window and prevents early browser check-in outside demo mode. Phone-focus uses the existing study challenge type (1) with the camera disabled, so public historical receipts cannot distinguish those two labels. Optional local study-camera verification never uploads frames. There is no video broadcast, cross-app blocking, or OS emergency-call exemption: these cannot be implemented by this browser app and the UI explains the limits. Pausing voice does not pause the on-chain timer.

Wallet transfers send actual **Devnet** SOL from the selected burner or Phantom wallet; they require a recipient address and amount. History filters the selected wallet's latest 100 indexed settlements; the global feed shows the latest 50. Public proof hashes and verified payout amounts are used instead of fabricated social posts, routes, balances or rewards.

## Prototype, profiles, demo community, and native-app roadmap

This website is the Shiicho hackathon **prototype**. A native mobile app is planned for OS-level controls and stronger sensor processing. The browser cannot block other apps, inspect calls/messages, enforce emergency exceptions, keep reliable background sensors on every device, or pause an existing on-chain vault deadline. Native app blocking requires platform-supported entitlements and permissions. Trusted activity verification and pausable vaults also require a revised verifier protocol and smart contract; a mobile app alone does not make client-supplied proofs trustworthy.

Implemented browser controls include optional screen wake lock while a vault is active, focus visibility warnings when the page is backgrounded, voice mute, sensor resume, local camera processing, and a check-in retry path. Wake locks may be released by the OS; sensor permissions, GPS availability, HTTPS, camera light, and device support still affect results. Physical-phone validation remains necessary. Camera rep counting is experimental; GPS/compass check-in does not verify another participant. Live camera rooms, real peer proximity, app blocking, true timer pause, and the additional activity catalog are marked **Coming soon** rather than presented as working capabilities.

Run `supabase/community.sql` after the base schema. Real `profiles` rows belong to Supabase Auth users and are readable/editable only by their owner under RLS. Google OAuth supplies the user's existing profile photo, name, and email. The Profile screen can persist a display name and bio. A wallet is still independent of Google identity; its ownership is not automatically linked by sign-in.

`demo_profiles` and `demo_feed_posts` contain twelve clearly fictional demo identities and sample posts. They are loaded from Supabase at runtime, with Realtime updates; the frontend does not bundle a mock-user array. Seeding never creates fake authentication accounts, transactions, proof hashes, or leaderboard earnings. The seed is idempotent and can be rerun via `node web/scripts/seed-community.cjs` using a local server-role key. Demo portrait photographs are sample assets from Random User (`randomuser.me`), served locally; names and stories are illustrative and are not asserted to identify the people pictured.

The 48 planned sub-tasks appear by category in the task picker and setup pages. They are visibly non-actionable until implemented. The existing six prototype task choices continue to use the deployed program's five challenge types.
