# Version 1.0.0 — Known-good functional baseline

Validation date: 2026-12-15 (Pacific time).
Tested application commit: `aa3b83eb0a9ff2a9e34879cc0bc9f8683ee4ea44`.
Release status: functional baseline approved; formal release tag pending creation.
Production: https://immaculategardensart.com and https://www.immaculategardensart.com.

## Architecture

Static bilingual HTML/CSS/JavaScript, built with Python 3 (scripts/build.py), served by Cloudflare Workers static assets. The GitHub main branch is connected to Cloudflare Builds. Worker icy-bush-0311 serves GET /api/inquiry-config and POST /api/inquiry. The browser obtains a Turnstile token; the Worker checks the same-origin request, request size, fields, honeypot, rate limit and Turnstile token (including action and hostname) before calling Resend. A successful provider response triggers the thank-you screen. Resend acceptance is not a guarantee of inbox delivery. No database or queue is present.

Public artist name: Saul Urias. Recipient and mailto fallback: immaculategardensart@gmail.com. Sending identity: inquiries@notify.immaculategardensart.com. Reply-To is the validated visitor address. See [email setup](EMAIL-SETUP.md) for runtime configuration; do not copy production secrets to local or preview environments. The rate limiter is approximate and local to a Cloudflare location. Idempotency keys combine the request UUID and payload digest to help prevent duplicate sends.

## Resolved defects

| Commit | Change |
| --- | --- |
| 2814ff8 | Replace unreliable FormSubmit integration with gated Worker, Turnstile and Resend. |
| a13f290 | Add stage-specific backend diagnostics with sanitized categories and correlation trace. |
| 8d99b51 | Replace fetch redirect error mode with manual mode and explicitly reject redirects; resolves observed TypeError at turnstile_request. |
| cb12866 | Change inquiry recipient and public artist name across active sources and build. |
| d1a5a03 | Keep the primary submission flow visible while initializing; show fallback only on failure. |
| aa3b83e | Use AbortController plus timer and cryptographically random UUID fallback for older Safari; add sanitized browser diagnostics. |

## Functional validation (owner-reported)

| Test | Result |
| --- | --- |
| Firefox desktop | Pass |
| Chrome desktop | Pass |
| Mobile browser | Pass |
| English form | Pass |
| Spanish form | Pass |
| Earlier Safari installation, English and Spanish | Pass after compatibility fix |
| Latest Safari | Pass reported |
| Production API success response and thank-you screen | Pass; observed HTTP 200, 371 ms in supplied browser screenshot |

Exact browser/OS versions and device models were not recorded. Earlier passes predate the last Safari-specific patch; a complete rerun of all combinations at the exact tagged commit is not documented. The owner reported successful submissions; separate delivery-event evidence and receipt in the updated Gmail inbox should be recorded explicitly before treating email delivery as independently verified. No formal security, load, accessibility or failure-injection certification is claimed.

## Known browser observations

Firefox developer tools displayed third-party Turnstile warnings involving Permissions Policy features, deprecated APIs, partitioned storage, font sanitization, WebGL context loss, unused preloads, console traces and HTTP 401 on the private-access-token endpoint. The successful submission occurred despite these messages. Treat as observed non-blocking in the tested session; investigate if correlated with future user-facing failures. Do not weaken browser or application security merely to suppress warnings.

## Regression checklist for subsequent releases

- [ ] Confirm build succeeds and generated dist matches source; check production deployment commit.
- [ ] Test both custom hostnames, English and Spanish, desktop Chrome/Firefox/Safari and mobile; record browser/OS versions and date.
- [ ] Check loading, verification, enabled submission, sending, success and new inquiry states; fallback is available when unavailable or failed.
- [ ] Submit a clearly labeled test, confirm HTTP 200, Resend acceptance and delivered event, new mailbox receipt, correct content and Reply-To.
- [ ] Confirm required fields, malformed/oversized input, honeypot, disallowed origins and wrong or expired verification tokens are rejected.
- [ ] Test rate limits and retries safely; verify idempotency and preservation of form fields on failure.
- [ ] In isolated staging, simulate provider failures/timeouts; confirm fallback and no false success.
- [ ] Verify no credentials or customer input are exposed in logs or frontend code; check accessibility and keyboard navigation.
- [ ] Record results and deployment identifiers; do not mark unrun tests as passed.

## Recovery and maintenance

Use the tested commit as the rollback reference. Prefer Cloudflare deployment rollback to a previously verified version or a reviewed Git revert; verify that runtime bindings and secrets remain correct, and rerun the functional checks. If submission is unsafe or unavailable, disable INQUIRY_ENABLED in runtime settings to expose the email fallback. Use Worker Observability and Resend events to diagnose failures; capture stage, errorName, reason and trace, not customer contents or credentials.

Keep GitHub as source of truth. Do not rewrite history or move the release tag once created. Existing older downloadable ZIPs and Git history may still contain superseded public contact/name details; these are not part of the validated live site and have not been regenerated or purged. Review privacy notice and provider data handling before broader rollout.

For a reusable artist platform, separate per-artist recipient, sender identity, authorized hostnames, Turnstile configuration and branding; retain independent secrets, origin validation and rate limiting. This is a future design direction, not implemented multi-tenant functionality.
