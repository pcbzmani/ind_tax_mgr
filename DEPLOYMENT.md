# Deployment Guide — GitHub + Netlify + Razorpay

This walks you through deploying the ITR Filing Assistant from scratch. It assumes you already have:

- A GitHub account
- A Netlify account (free tier is fine)
- A Razorpay account with **test mode** keys (and later, KYC-approved live keys)

Estimated time: **15-20 minutes**.

---

## Step 1 — Push the project to GitHub

Open a terminal in the `itr-assistant-app` folder.

```bash
git init
git add .
git commit -m "Initial commit: ITR Filing Assistant"
```

Create a new empty repository on GitHub (e.g. `itr-filing-assistant`). **Do not** add a README or .gitignore — your local folder already has them.

Then connect and push:

```bash
git branch -M main
git remote add origin https://github.com/<your-username>/itr-filing-assistant.git
git push -u origin main
```

Verify on GitHub that `index.html`, `netlify.toml`, `package.json`, and the `netlify/functions/` folder are all visible. The `.env` file (if you created one for local dev) **must not** appear — it is excluded by `.gitignore`.

---

## Step 2 — Connect the repo to Netlify

1. Go to https://app.netlify.com → **Add new site** → **Import an existing project**.
2. Choose **GitHub** as the Git provider, authorise Netlify, and pick your `itr-filing-assistant` repo.
3. Netlify reads `netlify.toml` automatically. The defaults are correct:
   - **Build command:** *(leave blank — the toml file says no build is required)*
   - **Publish directory:** `.`
   - **Functions directory:** `netlify/functions`
4. Click **Deploy site**.

The first deploy will build in ~30 seconds. You'll get a URL like `https://random-name-12345.netlify.app`. Open it — the chat interface should load. The "Make a donation" button will exist but **payments will fail until Step 3** because the Razorpay env vars are not set yet.

(Optional) Rename the site under **Site configuration → Change site name** to something memorable, e.g. `itr-assist.netlify.app`.

---

## Step 3 — Get Razorpay test keys

1. Sign in at https://dashboard.razorpay.com.
2. Make sure the dashboard is in **Test Mode** (toggle in the top bar).
3. Go to **Account & Settings → API Keys → Generate Test Key**.
4. Copy the **Key ID** (starts with `rzp_test_`) and **Key Secret**. The secret is shown only once — store it safely.

---

## Step 4 — Add Razorpay keys to Netlify

1. In your Netlify site dashboard, go to **Site configuration → Environment variables**.
2. Add **two** variables:

   | Key | Value |
   |---|---|
   | `RAZORPAY_KEY_ID` | `rzp_test_xxxxxxxxxxxx` |
   | `RAZORPAY_KEY_SECRET` | (your test key secret) |

3. Save. Then trigger a redeploy: **Deploys → Trigger deploy → Deploy site**. Environment variables only become available to functions after a deploy.

---

## Step 5 — Test the donation flow

1. Open your site at `https://your-site.netlify.app`.
2. Click the **Make a donation** button in the right sidebar.
3. Enter `100` as the amount, click **Pay securely**.
4. The Razorpay checkout overlay should open. Use Razorpay's test cards:

   | Type | Card number | Any expiry / CVV |
   |---|---|---|
   | Visa | `4111 1111 1111 1111` | future date / `123` |
   | Mastercard | `5267 3181 8797 5449` | future date / `123` |

   For OTP, use `1234` (Razorpay's test OTP).

5. On success you should see the toast "Thank you for your support! Payment verified." in the bottom-right corner.

If something fails:

- Open the browser DevTools console for client-side errors.
- Check Netlify **Functions → Logs** for backend errors. Most issues are: env var typo, missing `package.json` dependency, or wrong function path.

---

## Step 6 — Going live with real payments

When you're ready to accept real money:

1. Complete KYC on Razorpay (PAN, bank account, business proof).
2. Once approved, switch the dashboard to **Live Mode** and generate **Live Keys**.
3. In Netlify, replace `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` with the live values.
4. **Redeploy** the site.
5. Do a small real-money test (Rs 10) yourself before announcing it.

Important compliance notes:

- This implementation processes one-time payments. For recurring donations or subscriptions, additional Razorpay setup is needed.
- The notes in the modal say "No 80G deduction is provided." If you want to issue 80G receipts, you must register your entity as a 12A/80G-approved trust and add receipt-issuing logic.
- Keep transaction records for your books (Razorpay dashboard exports CSVs).

---

## Step 7 — Custom domain (optional)

In Netlify → **Domain management → Add a custom domain**, enter your domain (e.g. `itrhelp.in`) and follow the DNS instructions. Netlify provisions a free Let's Encrypt SSL certificate automatically.

---

## Troubleshooting

**"Razorpay keys are not configured" error:**
The function cannot read the env vars. Re-check the spelling in Netlify Environment variables, and trigger a fresh deploy.

**"Invalid signature" on verification:**
This means the signature returned by Razorpay does not match what the server computed. Confirm `RAZORPAY_KEY_SECRET` matches the secret of the same key pair as `RAZORPAY_KEY_ID` (test secret with test key id, live secret with live key id — never mixed).

**Function returns 404:**
The redirect rule in `netlify.toml` maps `/api/*` to `/.netlify/functions/:splat`. If you renamed the functions, update the calls in `index.html` accordingly.

**"Payment library failed to load":**
The Razorpay JS SDK at `checkout.razorpay.com/v1/checkout.js` was blocked (ad blocker, network firewall). Try a different network.

**Want larger donations than Rs 1,00,000?**
Increase the upper limit in `netlify/functions/create-order.js`. Also check Razorpay's per-transaction limits for your account tier.

---

## Updating the site

Make changes locally, then:

```bash
git add .
git commit -m "Describe what changed"
git push
```

Netlify auto-deploys every push to `main`. The deploy log appears under **Deploys**.
