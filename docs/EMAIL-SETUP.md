# Immaculate Gardens inquiry email setup

FormSubmit is no longer used. The existing Cloudflare Worker serves the static site plus /api/inquiry-config and /api/inquiry. Until all settings below exist and INQUIRY_ENABLED is true, the form remains disabled with a direct email link.

1. Create or sign into Resend. Add the sending domain **notify.immaculategardensart.com** at https://resend.com/domains. In Cloudflare DNS add the exact sending verification records Resend provides, including DKIM and SPF/return-path MX. Do not alter existing apex/WWW records or mail records for other hostnames. Verify the subdomain in Resend. Sender: inquiries@notify.immaculategardensart.com. Recipient: immaculategardensllc@gmail.com. Create a sending-only API key restricted to the verified subdomain where supported.
2. In Cloudflare Turnstile create a Managed widget, hostnames immaculategardensart.com and www.immaculategardensart.com. Copy the site key and secret key. Do not use testing keys in production.
3. In Workers & Pages > icy-bush-0311 > Settings > Variables and Secrets, add runtime settings (not Builds settings):
   - RESEND_API_KEY: Secret
   - TURNSTILE_SECRET_KEY: Secret
   - TURNSTILE_SITE_KEY: Text
   - INQUIRY_ENABLED: Text, initially false
   Never add secrets to GitHub or frontend source. The public site key alone is returned by the config endpoint when enabled. Wrangler keep_vars preserves dashboard variables.
4. Verify Cloudflare's new deployment succeeds with Wrangler 4.36+ and both domains load. Check /api/inquiry-config returns {"enabled":false} until ready. Confirm direct email contact works.
5. Set INQUIRY_ENABLED to true in runtime settings and deploy/save. Check /api/inquiry-config returns enabled true. Submit a clearly identified test from each production hostname and confirm the email arrives in Gmail, with the test sender in Reply-To. Verify Resend email event delivery status; API acceptance alone does not prove inbox delivery. Check Spanish, required fields, failed verification, and a mobile browser. If any test fails, set INQUIRY_ENABLED to false immediately.
6. Review Worker logs and Resend dashboard for delivery troubleshooting. Worker logs intentionally include only a random trace, category/status and provider email ID, never form contents or secrets. Resend processes customer information; review its privacy/data retention terms and update the site's privacy notice as appropriate.

The Worker validates origin, request size, fields, allowed services, Turnstile action and hostname, and uses a Cloudflare rate limiting binding (five attempts per minute per IP per location, approximate, not a strict global cap). Namespace 2026121101 is chosen for this project; verify it does not collide with an existing namespace in your account. The recipient and sender are fixed server-side. The idempotency key combines a client request ID and a server-side hash of the validated payload to help avoid duplicate emails on retry. No database or delivery queue is included; users retain input if the provider cannot confirm submission. Direct email requires an email client. Actual delivery must be tested after credential setup.

Local static hosting and unapproved preview hostnames are intentionally not enabled for real email delivery. Do not share production credentials with preview deployments.
