# ADR-0005 · Android-only Fundora

The user selected Android as the Testnet product for recipients, sponsors, verifiers and staff, with the promotional website as the first delivery. Sponsors invite project participants. The public site offers the approved signed APK when available. The Next.js API continues to back Android. Retired browser routes redirect to the public site.

Android uses the existing role and wallet permissions. It supports the existing lifetime-extension operation for enrolled actors. The native signer verifies the selected contract, the zero-argument call and the absence of authorization entries. Deployment checks the exact award ID and policy hash from the saved manifest. A first-login session can complete password setup before accessing product data. Staff can provision an unprivileged account and grant sponsor eligibility through the existing staff flow.

Restore signing with the enrolled wallet where its recovery words are supported. Existing browser-only wallets may require a compatible recovery phrase and derivation path. A confirmed award keeps its enrolled addresses.

Apply the PR #14 migration before deploying the combined API. Configure FUNDORA_ANDROID_APK_URL only with an approved, signed, versioned HTTPS APK. Record the certificate, SHA-256, file size and results for fresh install and in-place upgrade. Publication and live phone-backed Testnet submission have separate authorization.

This decision supersedes the browser handoffs in ADR-0003 and ADR-0004 and the web-only lifetime extension in ADR-0004. The award contract and Testnet rules continue to apply.
