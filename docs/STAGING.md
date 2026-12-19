# Staging and release workflow

Production baseline: `30b363acf2fedcb7c7b18d08c74e574adeffcbfc` (v2.0 baseline, not a Git tag).

- `main` is the production branch. Cloudflare Builds runs `python3 scripts/build.py`, then `npx wrangler@4 deploy`. Do not push experimental work to main.
- `staging` is the integration and acceptance-test branch. Cloudflare Builds runs the same Python build, then `npx wrangler preview` (Wrangler 4.135.0+).
- Create feature branches from staging. Review and merge into staging; test the branch Preview URL. Open a pull request from staging into main only when approved. Merge to main is a production deployment.
- Preview settings explicitly disable the inquiry API. Additionally, the Worker rejects API requests from non-production hostnames. Do not add production secrets to Previews, and do not manually use live email/contact links while testing. A dedicated test-mode form can be added later if needed.
- Preview URLs are public by default; configure Cloudflare Access before putting unpublished or sensitive content on staging. Use the actual Preview URL in the dashboard; do not use production routes to test.
- Verify bilingual navigation, mobile layout, carousels, before/after order, media loading and muted video, contact UI and absence of real inquiry submission. Check the production site remains unchanged.
- Record the approved commit for each release and retain the previous production commit for rollback. Confirm Cloudflare's active deployment before declaring a release successful.

## First preview acceptance checks

- Confirm Cloudflare shows a successful build for `staging` using the Preview command, not the production deploy command.
- Open the branch Preview URL and confirm the current workshop captions and gallery appear; verify `/api/inquiry-config` does not enable sending on the Preview hostname.
- Confirm the preview is excluded from search indexing and sign-in is enforced before sharing any draft material. Do not share or test with real client information until these checks pass.
- Confirm `main` still points to the baseline commit above and that the production website remains available.
