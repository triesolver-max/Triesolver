# TrieSolver (`triesolver.com`)

**Digital Growth Partner — Choose the Right Path. Solve Your Problem.**  
Built for local businesses in Silchar, Assam, India.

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

## `[OWNER TO CONFIRM]` Launch Checklist

Before publishing to `triesolver.com`, please confirm and update the following items:

1. **`[OWNER TO CONFIRM]` Official WhatsApp Number**  
   Replace `https://wa.me/91XXXXXXXXXX` in `src/config/site.ts` with TrieSolver's active business WhatsApp number.
2. **`[OWNER TO CONFIRM]` Active Pricing Track (Track A vs Track B)**  
   Confirm whether both Track A (`₹999` / `₹1,999` / `₹3,999`) and Track B monthly plans (`₹999/mo` / `₹3,999/mo` / `₹4,999/mo`) remain active together in `src/data/pricing.json`.
3. **`[OWNER TO CONFIRM]` GST Rate & Registration Status**  
   Confirm whether `gstRate: 0.18` in `src/config/site.ts` should appear as optional (`"if applicable"`) or mandatory based on TrieSolver's current GST registration.
4. **`[OWNER TO CONFIRM]` Governing Law & Legal Counsel Review**  
   Have a qualified local lawyer in Silchar, Assam review the 10 clauses in `src/pages/TermsPage.tsx` (particularly Clause 10 jurisdiction: Silchar, Cachar District, Assam, India) prior to commercial use.
5. **`[OWNER TO CONFIRM]` Authorized Founder Emails & Transactional Sender**  
   Verify `ADMIN_EMAILS` in Secrets includes Sharuk, Deep, and Fahim's Google emails, and configure `RESEND_API_KEY` or SMTP credentials for `triesolver@gmail.com`.
