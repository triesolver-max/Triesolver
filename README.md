# TrieSolver (`triesolver.com`)

**Digital Growth Partner — Choose the Right Path. Solve Your Problem.**  
Headquartered in Silchar, Assam — supporting local and Pan-India businesses.

---

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4 (dark default + light mode toggle), Framer Motion (`prefers-reduced-motion` aware), Lucide icons + custom `TrieSolverMark` SVG.
- **Backend**: Node.js + Express (`server.ts`), Drizzle ORM + Cloud SQL PostgreSQL (`src/db/`), Multer local/bucket file uploads (`/api/upload`), Firebase Admin authentication for `/admin`, and Gemini Decision 1 (`gemini-decision-1` via `ai.decisions.create`) for calibrated lead triage, routing, credential detection, and brief readiness scoring.
- **Transactional Emails**: 11 responsive HTML + plain-text templates (`src/lib/email/`) supporting Resend API, Nodemailer SMTP, and PostgreSQL `email_logs` fallback.

---

## Local & Production Setup

1. **Environment Variables**  
   Configure `.env` (or AI Studio Secrets) using `.env.example` as reference:
   - `GEMINI_API_KEY` — enables `gemini-decision-1` brief fit check & lead scoring.
   - `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD` — Cloud SQL PostgreSQL connection parameters.
   - `RESEND_API_KEY` or `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` — optional email transport (falls back to PostgreSQL `email_logs` preview logging when unset).
   - `ADMIN_EMAILS` — comma-separated list of authorized Google Sign-In founder emails.
   - `ADMIN_SECRET_KEY` — optional header/unlock key for programmatic or fallback `/admin` access.
   - `TURNSTILE_SECRET_KEY` — optional Cloudflare Turnstile verification secret.

2. **Push Database Schema**
   ```bash
   npx drizzle-kit push --config=src/db/drizzle.config.ts --force
   ```

3. **Run Development Server**
   ```bash
   npm run dev
   ```

4. **Build & Run Production**
   ```bash
   npm run build
   npm start
   ```

---

## Admin Panel (`/admin`)
- Supports **Email & Password** login (default admin email: `triesolver@gmail.com`), **Google Sign-In**, and optional `ADMIN_SECRET_KEY`.
- **First-run setup**: If `ADMIN_LOGIN_PASSWORD` / `ADMIN_LOGIN_PASSWORD_HASH` is not set in environment variables, the first visitor to `/admin` sees an inline one-time setup form that hashes and locks the password in PostgreSQL (`scrypt` + random salt).
- **Secrets override**: Setting `ADMIN_LOGIN_EMAIL` and `ADMIN_LOGIN_PASSWORD` (or `ADMIN_LOGIN_PASSWORD_HASH`) in your hosting Secrets panel always overrides the database credential.
- Session tokens are held in browser memory only and expire after 12 hours.

---

## Connect to AWS Amplify
This repository includes a ready-to-use `amplify.yml` build specification for **AWS Amplify Hosting**:

1. Push this project to your GitHub repository.
2. Open **AWS Amplify Console** → **Create new app** → connect your GitHub repo and branch.
3. Amplify automatically detects `amplify.yml` (`npm ci` → `npm run build` → outputs `dist/` with SPA fallback rules).
4. **Backend API note**: Because this app includes an Express backend + PostgreSQL database (`/api/*`), host the Node.js server separately (for example on AWS App Runner, Elastic Beanstalk, EC2, or Google Cloud Run) and set:
   - In **AWS Amplify → Environment variables**: `VITE_API_BASE_URL=https://your-backend-api-url`
   - In your **Backend server env vars**: `ALLOWED_CORS_ORIGINS=https://triesolver.com,https://www.triesolver.com,https://main.<app-id>.amplifyapp.com`
5. Attach `triesolver.com` in **AWS Amplify → Hosting → Custom domains**, and add `triesolver.com` to Firebase Console → Authentication → Authorized domains if using Google Sign-In.

---

## `[OWNER TO CONFIRM]` Launch Checklist

Before publishing to `triesolver.com`, please confirm and update the following items:

1. **Triesolver Support Team WhatsApp Links Configured**  
   CEO (`+91 98644 45376`), CTO (`+91 93659 19269`), CMO (`+91 91811 38410`), and the `Triesolver support team` WhatsApp group invite link are configured in `src/config/site.ts` (overrideable via `VITE_WHATSAPP_GROUP_URL`).
2. **`[OWNER TO CONFIRM]` Active Pricing Track (Track A vs Track B)**  
   Confirm whether both Track A (`₹999` / `₹1,999` / `₹3,999`) and Track B monthly plans (`₹999/mo` / `₹3,999/mo` / `₹4,999/mo`) remain active together in `src/data/pricing.json`.
3. **`[OWNER TO CONFIRM]` GST Rate & Registration Status**  
   Confirm whether `gstRate: 0.18` in `src/config/site.ts` should appear as optional (`"if applicable"`) or mandatory based on TrieSolver's current GST registration.
4. **`[OWNER TO CONFIRM]` Governing Law & Legal Counsel Review**  
   Have a qualified local lawyer in Silchar, Assam review the 10 clauses in `src/pages/TermsPage.tsx` (particularly Clause 10 jurisdiction: Silchar, Cachar District, Assam, India) prior to commercial use.
5. **`[OWNER TO CONFIRM]` Authorized Admin Credentials & Transactional Sender**  
   Claim your admin password on `/admin` (or configure `ADMIN_LOGIN_EMAIL` / `ADMIN_LOGIN_PASSWORD` in Secrets), verify `ADMIN_EMAILS` includes authorized Google accounts, and configure `RESEND_API_KEY` or SMTP credentials for `triesolver@gmail.com`.
