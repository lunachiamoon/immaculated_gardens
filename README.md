# Immaculate Gardens

Client-facing bilingual website for Saul Urias, Garden Artist & Designer serving the Portland, Oregon metro area.

## Contents

- Artist introduction and garden philosophy
- Consultation, design, signature commissions, and stewardship
- English and Spanish text
- One-page inquiry form with direct email delivery

The inquiry form uses a same-origin Cloudflare Worker API with Turnstile verification and Resend email delivery to `immaculategardensart@gmail.com`. It remains disabled until the runtime settings are configured and explicitly enabled. See [Email setup](docs/EMAIL-SETUP.md). The garden image is an illustrative generated study, not a photograph of Saul's work. The artist portrait is the supplied photograph of Saul Urias.

## Run locally

Requires Python 3; no npm dependencies.

```sh
python3 -m http.server 8000
```

Open http://localhost:8000.

## Build

```sh
python3 scripts/build.py
```

The build writes `dist/index.html` with inline CSS and JavaScript, copies the garden study, artist portrait, and portfolio images to `dist/`, and writes `immaculate-gardens-saul.html` with the images embedded for a portable single-file version.

Cloudflare Workers deploys the static output and `src/worker.js` together via `wrangler.jsonc`. Static-only local hosting keeps email submission disabled. The repository contains no API credentials.
