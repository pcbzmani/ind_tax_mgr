# ITR Filing Assistant

A chat-style web application that guides Indian taxpayers through filing their Income Tax Return for **FY 2025-26 / AY 2026-27**. Built as a static site with serverless functions for Razorpay payment integration.

## Features

- Chat-based, step-by-step ITR filing guidance
- Both **New regime (default)** and **Old regime** tax computation
- Section 87A rebate, marginal relief, surcharge & cess automatically applied
- ITR form recommendation (ITR-1 / ITR-2 / ITR-3 / ITR-4) based on profile
- Document checklist generated from your income sources
- Capital gains computation (post-Budget 2024 rates)
- Optional Razorpay donation flow to support development

## Architecture

```
itr-assistant-app/
├── index.html               # Single-file SPA (chat UI + tax engine)
├── netlify.toml             # Netlify build config + redirects + headers
├── package.json             # Razorpay SDK dependency for functions
├── .gitignore               # Keeps node_modules and .env out of git
└── netlify/
    └── functions/
        ├── create-order.js   # POST /api/create-order  → creates Razorpay order
        └── verify-payment.js # POST /api/verify-payment → verifies HMAC signature
```

The frontend is a single HTML file with no build step. The two Netlify Functions keep the Razorpay `key_secret` on the server — only the public `key_id` is sent to the browser.

## Local development

```bash
npm install
npm run dev          # runs `netlify dev` on http://localhost:8888
```

You will need a `.env` file (never commit this) with your test keys:

```
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxx
```

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the full GitHub → Netlify → Razorpay walk-through.

## Disclaimer

This tool is for guidance only. Always verify against the latest CBDT notifications and consult a qualified tax professional for complex cases. The author makes no warranty and accepts no liability for filing decisions made using this tool.
