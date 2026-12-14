# Operations notes

The Android app serves all Fundora roles. The public site and mobile API run on Vercel.

## Local development (no cloud required)

1. Install Docker Desktop, Node 22+, and use the repo `web/` npm toolchain.
2. From the repo root: `npx supabase start` (uses `supabase/config.toml`; signups disabled).
3. Copy `web/.env.example` → `web/.env.local` and fill values from `npx supabase status`.
4. `npm --prefix web install`
5. `npm --prefix web run dev` → http://127.0.0.1:3000
6. Contract tests: `cargo test --manifest-path contracts/award/Cargo.toml --locked`
7. App unit tests: `npm --prefix web test`

## Hosted preview

- URL: https://fundora-instaward.vercel.app
- Supabase project: `proofpay-preview` (`vttmpwgtnfpowgwdwcwz`) — project id unchanged; public hostname is Fundora
- Preview env keeps `STELLAR_USE_FAKE_RPC=1` and `STELLAR_ALLOW_SUBMISSION=0`
- Free-tier notes: Supabase Free pauses after **7 idle days** and has **no automatic backups**. Dump before risky changes: `npx supabase db dump`.
- Vercel Hobby is **personal / non-commercial** (POC/MVP only).

## CI/CD

### Canonical deploy target

| Item | Value |
|---|---|
| Vercel project | **`fundora` only** (`jefferson-tuparans-projects/fundora`) |
| Root directory | **`web`** (repo root is not the Next app) |
| Framework | Next.js, Node **22.x** |
| Production URL | https://fundora-instaward.vercel.app |
| GitHub repo | `storms23/Fundora` |

Do **not** create or link an empty Vercel project named `web`. That mis-check failed PR #5. If a PR shows a Vercel failure for the wrong project, unlink it and keep only `fundora`.

### GitHub Actions

| Workflow | File | When | Jobs |
|---|---|---|---|
| **CI** | [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) | PR / push to `main` or `dev` | `web` (lint, typecheck, unit tests, build), `contracts` (`cargo test --locked`) |
| **Preview smoke** | [`.github/workflows/smoke.yml`](../.github/workflows/smoke.yml) | Push to `main`, or manual `workflow_dispatch` | HTTP 200 for `/` (Fundora landing) and `/sponsors` (redirects to `/`) |

CI uses FakeRpc-safe stub env only (`STELLAR_ALLOW_SUBMISSION=0`, `STELLAR_USE_FAKE_RPC=1`). It never sets Freighter wallets, service-role production keys, or Mainnet flags. Playwright and Freighter E2E stay out of CI until separately authorized.

Required status checks for merge (once branch protection is on): **`web`**, **`contracts`**, and **Vercel** (from project `fundora`).

### Bounded self-heal

What we do:

- Cancel in-progress CI runs on the same PR/ref (`concurrency`).
- Operator **Re-run failed jobs** once for infra flakes (runner outage, network). Do not treat product test failures as flakes.
- Preview smoke detects a bad production deploy (non-200 on `/` or `/sponsors`). Smoke **does not** auto-revert or force-push.
- Product reconcile: `POST /api/v1/cron/reconcile` with `Authorization: Bearer $CRON_SECRET` for stuck `SUBMITTED` / `UNKNOWN` / `SIGNED` ops during an authorized Testnet rehearsal. CI must not call this against live Testnet without explicit authorization.

What we do **not** do:

- Auto-merge, AI auto-fix PRs, or inventing Testnet evidence.
- Silent rewrite of `main` history.
- Paid monitoring or Mainnet pipelines.

### Runbooks

**Wrong Vercel project / root**

1. Confirm the failing check URL is under `…/fundora/…`, not an empty `web` project.
2. In Vercel → Project Settings → General: Root Directory = `web`.
3. Redeploy or push an empty commit only if needed to retrigger.

**Smoke failed after merge**

1. Open the failed **Preview smoke** run and the Vercel deployment logs.
2. Roll back the deployment in Vercel **or** revert the bad commit on `main` (prefer revert over force-push).
3. Re-run **Preview smoke** via Actions → workflow_dispatch when the host is healthy again.

**Supabase Free paused (idle ~7 days)**

1. Preview returns 5xx or auth/DB errors.
2. Unpause the Supabase project in the dashboard; confirm Vercel env still matches.
3. Re-smoke `/` and `/sponsors`.

**Flaky CI**

1. Confirm the failure is runner/network (not assertion/lint).
2. Actions → Re-run failed jobs (once).
3. If it fails again the same way, fix the product or workflow — do not keep re-running.

### Branch protection (manual GitHub settings)

After CI has at least one green run on `main`:

1. GitHub → `storms23/Fundora` → Settings → Branches → Add rule for `main`.
2. Enable **Require a pull request before merging**.
3. Enable **Require status checks to pass before merging** and select: `web`, `contracts`, `Vercel`.
4. Enable **Do not allow bypassing the above settings** for admins if the team agrees.
5. Disable force-pushes to `main`.
6. Leave `dev` unprotected or mirror the same checks once it tracks `main`.

Branch protection cannot be fully expressed in repo files; an org/repo admin must click these settings.

## Android Testnet release

The Vercel production variable `STELLAR_WASM_HASH` and the production profile?s `EXPO_PUBLIC_AWARD_WASM_HASH` in [mobile/eas.json](../mobile/eas.json) use the same verified Testnet code hash.

```text
bfc28602f0461cf447c72c44e31c70da9ca11965e66f51e3ec1d60be99db40d8
```

The public hash can be shared with collaborators. The `production` EAS profile includes it, so a separate Expo dashboard entry is optional. Update Vercel and the EAS profile together if the approved contract changes. Vercel applies environment changes on a new deployment, and the Android build embeds its value at build time.

For a rehearsal, verify the target Supabase migration `20261202090000_mobile_design` and use isolated Testnet data. Keep FakeRpc records separate from live Testnet records. Live RPC reads require `STELLAR_USE_FAKE_RPC=0`, the Testnet passphrase and a Testnet RPC endpoint. Set `STELLAR_ALLOW_SUBMISSION=1` only in an environment approved for real Testnet submissions.

Use the enrolled Android wallets for sponsor funding, recipient submission, verifier approval and sponsor payment. Track results in [verification](VERIFICATION.md). See [the Android release decision](decisions/0005-android-only.md) for signed APK approval and publication.

## Secrets

Never commit `.env.local`, service-role keys, wallet secrets, or personal evidence. Browser code receives no server secrets. CI rejects a committed `web/.env.local` or root `.env.local`.

## Django rollback

Product Django packages were removed in Phase 10. Full restore: `git checkout django-final`. Archived golden test sources: `oracle/django-tests/`.

## Mobile app (Expo, added 19 Nov 2026)

- Server switch: `MOBILE_BEARER_AUTH=1` enables cookie-less bearer requests and mobile login ([HTTP interfaces](HTTP_INTERFACES.md#mobile-app-access-19-nov-2026-adr-0002)). Set it to `0` to cut off every phone client immediately without a deploy of the app.
- App setup, checks, EAS profiles and versioning: [mobile/README.md](../mobile/README.md). EAS project `@jasperngo890/fundora` is linked. An Expo account with build access is required to start a cloud build.
- Authorization still required for: EAS builds that consume plan credits beyond the free tier, store submission, and push notifications.
