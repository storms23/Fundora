# Fundora Android and website implementation plan

**Product decision · 4 December 2026.** Android is the product for recipients, sponsors, verifiers and staff. Switch the website to promotion as the first delivery, accepting temporary gaps in Android coverage. Anyone may download the released APK. Sponsors invite participants. Keep Fundora’s Figma identity, allow refinements, and polish the recipient’s journey first.

**Baseline.** Main was at `5aba94c` and open PR #14 at `03c554c` when planned. The PR contains much of the Android redesign and the new API. Its Android screens, SQL and previously green CI are a starting point. The older preview APK predates them. Target release quality on Android with synthetic Testnet awards. Publishing the site or APK and live signing still follow the existing authorization boundaries.

## Ownership and integration

Use one lead and up to three workers. Give each editing worker a separate worktree and a written scope. Keep the current checkout’s local edits intact. At kickoff, the lead checks the PR revision again, records the new product decision in an ADR and the affected owner docs, and maps work to the existing OpenSpec tasks and A1–A10 criteria. Mark former browser-only requirements explicitly superseded where applicable.

| Worker | First assignment | Next assignment |
| --- | --- | --- |
| Website and distribution | Implement the immediate public-site cutover from main | Prepare and test the Android download and upgrade path |
| Android experience | Map Figma frames and build the recipient journey on PR #14 | Apply the accepted components to sponsor, verifier and staff journeys |
| API and signer | Close PR #14 signing gaps and document the mobile API contracts | Fill missing role workflows and operation recovery, in risk order |
| Lead | Own route inventory, shared interfaces, cutover order and integration | Run cross-role rehearsals and assign an independent reviewer for each change |

Workers hand back a diff, tests run, limitations, and evidence for their acceptance checks. The Android worker owns shared components and screen navigation. The API worker owns server handlers, SQL and native signing rules. The lead coordinates any shared mobile schema changes with both before editing. Rebase the PR work onto the site cutover and resolve conflicts in retired pages by retaining the cutover. Keep the API and mobile fixes from the PR. Review the combined build before merging.

## 1. Switch the website first

- [ ] In `web/app/page.tsx`, explain what Fundora does, show approved app imagery, label the Testnet environment, and explain how someone gets a sponsor invite. Give the signed Android download one prominent action when a verified artifact exists. Until then, show its availability honestly. Returning users should see which mobile functions are available during the transition.
- [ ] Retire the browser workflows under `/enter`, `/login`, `/password-change`, `/admin`, `/programs`, `/awards`, `/sponsors` and `/wallet-check`, including nested pages. Old bookmarks should open the public landing page without carrying award IDs or query parameters forward. Remove obsolete browser navigation and forms. Keep the Next.js API, existing mobile clients, private storage access, reconciliation jobs and operation history working.
- [ ] Inspect `web/proxy.ts` and the root layout so a visitor can load the public page without refreshing a Supabase session. Scope caching to public content. In `web/e2e/` and `.github/workflows/smoke.yml`, replace retired browser-page assertions with landing and redirect checks. Transfer their role, privacy and transaction assertions to API or Android tests.
- [ ] Prove the cutover on a local or already authorized preview. Test a fresh visitor, a signed-in browser bookmark, an API client receiving JSON, an old mobile build, and a pending operation reaching reconciliation. Cut the public site independently of PR #14 and the APK. Record which users lose which browser actions immediately, including legacy wallet users and users asked to change a temporary password.

## 2. Establish the Android and API foundation

- [ ] Use the migration in PR #14 before serving web/API queries that need `award.discarded_at` and the new invite/staff tables. Test both the old app against the upgraded backend and the new app against it. Check a signed-in session and award list. Keep schema changes and existing records if reverting the application.
- [ ] Close both signer findings. Compare each existing award’s contract ID and expected version with the selected award before unlocking. Compare deployment’s award ID and policy hash with the prepared manifest in Rust. Include mismatched values in regression tests, including a validly formed envelope for a different award. Pin the intended Testnet Wasm hash in the Android build.
- [ ] Inventory mobile links and error copy that send users to the website. Replace each with its Android destination or a precise temporary state naming what is unavailable. Trace forced password changes through `mobile/src/hooks/use-session.tsx` and the session API. A newly provisioned account must finish password change before accessing protected work. Test relaunch, cancellation and an expired session.
- [ ] Exercise open-operation recovery, biometric cancellation and retry, stale award data, and legacy wallets. An ambiguous submission stays pending or unknown until reconciliation. Restore the enrolled address when supported. A mismatched or inaccessible wallet must leave existing awards and signing authority intact. Identify affected external-wallet users before releasing any new signing path for them.

## 3. Make recipient onboarding the first finished journey

- [ ] On the entry screen give existing users sign-in and new recipients “Join with an invite code”. Preview the sponsor, project and role before acceptance. Reuse an existing account when appropriate. Handle expired, claimed and reissued codes explicitly.
- [ ] Preserve this sequence through a cold restart: accept → create, restore or use a wallet → prove ownership → open the invited project. Use server-backed invitation and membership state. Keep raw invite codes, recovery words and evidence out of navigation history, logs and persistent UI caches.
- [ ] Fix the active-member/no-award state in the Projects tab. Show the project title and “Your sponsor will assign an award.” Once an award needs attention, lead with the next permitted action and its deadline. Make wallet balance and history secondary. A verifier awaiting appointment should see that staff act next, including after reopening the app.
- [ ] Extend the Maestro journeys in `mobile/.maestro/`. Test a new recipient, an existing account joining another project, restart after acceptance and after wallet proof, and a recipient returning with an actionable award. Pass when the person can identify their project and next step without re-entering the code. Keep recovery words and biometric prompts out of captured evidence.

## 4. Refine the visual design and measure the result

Start with three light-mode reference pairs: invitation preview, recipient project with and without an award, and signing review with its resulting receipt. Use the Figma page “Final · Complete user flows” and synthetic Android captures at a matching viewport. Expand the comparison to all 98 frames, recording implemented, intentionally adapted with rationale, or outstanding. Current Figma access did not permit a direct visual audit. Frame exports can supply the same reference. Dark mode is a Fundora adaptation.

- [ ] Work in `mobile/src/constants/theme.ts`, `constants/motion.ts` and `components/ui.tsx` before introducing screen-specific styles. The existing amount card already has a green gradient and a shadow. Apply restrained elevation, a fine edge highlight and consistent rounding to the **one card that needs action**. Let the lime button carry the action. Use flat rows for history and avoid competing shadows on balance, status and navigation.
- [ ] In the award card, group the project name, current state, deadline and action in reading order. Keep money, fees, destination, signer, finality and errors easy to read on signing and receipt screens. A receipt should clearly distinguish submitted, unknown and confirmed. Test long project names, large text, dark theme, offline states, expired deadlines and multi-role navigation.
- [ ] Check TalkBack reading order, descriptive buttons, focus after navigation, reduced motion, 48 dp touch targets and 200% text on a narrow Android screen. Inspect tab labels with all applicable roles. Use text as well as color for status. Keep primary actions reachable above the system navigation and keyboard.
- [ ] Profile a release-like build before changing performance behavior. Record cold start to usable Projects screen, request counts by role, scrolling on the largest supported project, and response to the first signing tap on the same device and fixture. The current Projects screen starts activity and balance reads before some role redirects. Avoid those reads for users who immediately leave the screen, and defer secondary data if it delays the primary task. Compare before/after traces and retain changes with a measured benefit.

## 5. Finish the other three roles and the recipient award lifecycle

| Role | End-to-end acceptance on Android |
| --- | --- |
| Recipient | Join, restore a wallet, see the award, capture private evidence, retry interrupted upload, submit, respond to requested changes, dispute and read confirmed receipt. Check access denial for another recipient’s evidence. |
| Sponsor | Staff enable the first sponsor. Sponsor creates a project, invites both roles, creates and deploys the award, funds it, manages its own hold, replaces an eligible verifier, pays an approved award or refunds after expiry, and accesses the permitted audit/export. |
| Verifier | Accept, prove wallet ownership, see pending appointment, then review the assigned evidence after staff confirmation. Exercise request changes, approval, rejection, reopen where permitted, own hold, and replacement revocation. |
| Staff | Bootstrap via the authorized provisioning procedure, then provision eligible accounts, enable sponsors, confirm verifier appointments, issue reset codes and resolve support cases from Android. Preserve role separation, wallet proof, and restrictions on private evidence and chain signing. |

- [ ] Inventory browser-only duties from admin, audit, export and contract maintenance. Cover missing bearer-enabled server operations individually with role and object-access tests. Preserve wallet proof when replacing manual membership entry. Android should read audit and export data only with the requesting role’s existing entitlement.
- [ ] Give contract lifetime extension an explicit Android design and signer review. ADR-0004 leaves it on the web. Carry forward the contract’s current permissions and zero-argument ABI. Test the precise operation in Rust and on Android before exposing the button. Until supported, surface the limitation and its operational impact.
- [ ] Exercise deployment, funding, cancellation, submission, approval, rejection, reopening, hold, verifier replacement, payout and refund in their permitted states. Cover the five previously untested device actions, wallet restore, the reported missed first payout tap, and app restart with an open operation. Record FakeRpc UI evidence separately from actual native signing and confirmed Testnet evidence. Confirm authorization for the phone-backed live rehearsal before submitting.

## 6. Verify and distribute the APK

- [ ] Use a release APK profile in `mobile/eas.json`. Check `com.fundora.app`, signing certificate continuity, increasing Android version code, native Rust signer, intended backend and pinned Wasm hash. Verify clean install and in-place upgrade from a supported earlier build on Android. Record how legacy wallet data and pending work behave after upgrade.
- [ ] Run web lint, typecheck, unit tests and build; mobile lint, typecheck, Jest and signer Rust tests; the award contract suite; SQL access checks; browser cutover smoke; and Android role rehearsals. An independent reviewer checks rendered screens, role boundaries and signer changes against the accepted design and A1–A10. Record results in `docs/VERIFICATION.md`.
- [ ] For the approved release, record version, file size, SHA-256 and signing certificate, then verify the exact downloaded APK installs and opens the intended environment. Publish and enable the landing-page download only with release authorization. Test the previous supported APK against the new API. If a build is defective, withdraw the public link, keep reconciliation running and prepare a higher-version corrective APK that can update existing installs.

**Completion evidence.** A promotional website with working legacy redirects, a verified signed Android download, a documented result for each role journey, paired captures or a recorded deviation for each design frame, accessibility and performance evidence from Android, and a release record that distinguishes passing checks from remaining limitations.
