# GovtQuest — Phase 2 Detailed Change Report

**Branch:** `phase-2-stabilization` (branched from `main` at `0e19ec6`)  
**Scope:** Stabilize, complete, and secure existing functionality across authentication, password validation, routing/404 handling, contact form backend integration, and English/Tamil internationalization.

---

## 8.1 Executive Summary

Phase 2 focused on hardening and completing existing GovtQuest flows without rebuilding working modules or introducing unnecessary dependencies.

| Requirement | Status | Summary |
|---|---|---|
| **REQ 5** — Auth & Dashboard Behavior | **Complete** | Fixed login timing side-channel, resend concurrency, JSON/payload error status codes, 401 interceptor auth-route exclusions, cross-tab logout sync, return-to redirects, and dashboard placeholder/profile states. |
| **REQ 2** — Password Validation Consistency | **Complete** | Unified backend (`password-policy.js`) and frontend (`validators.js`) password rules (8 chars, <= 72 UTF-8 bytes, upper/lower/digit/special, no control chars), added structured error codes, removed length block from login, and added parity tests. |
| **REQ 3** — 404 Routing & Navigation | **Complete** | Added translated `NotFound` page (`*` and `/dashboard/*`), wrapped verification/recovery routes in `PublicOnlyRoute`, fixed `Footer` cross-page anchor navigation, removed dead search button in `Navbar`, fixed `npm run preview` root, and added Vercel/Netlify SPA fallbacks. |
| **REQ 4** — Contact Form Backend | **Complete (Migration Pending Apply)** | Built validated, sanitized, honeypot-protected, rate-limited `POST /api/contact`, Zoho notification email template, `ContactMessage` Prisma model + migration SQL, and wired `Contact.jsx` with full UI states. Supabase `DIRECT_URL` (`:5432`) was unreachable (`P1001`) from this network, so `prisma migrate deploy` remains for manual/CI execution. |
| **REQ 1** — Complete Tamil Translations | **Complete** | Translated all 62 previously English `dashboard.*` keys, fixed misplaced `hero.rotatingWord*` keys, removed `(டெமோ)` artifacts, replaced all hardcoded strings across auth/recovery/verify/404/feature pages, added `Noto Sans Tamil`, and achieved 338/338 key parity with 0 gaps. |

**Overall Risk Level:** Low–Medium. All automated frontend lint, production build, i18n parity, and backend workflow tests pass. The primary items for manual review are applying the `ContactMessage` migration on Supabase, verifying live Zoho SMTP contact email delivery, reviewing Tamil phrasing, and performing browser UI checks.

---

## 8.2 Baseline vs. Final State

| Check | Baseline (`main` @ `0e19ec6`) | Final (`phase-2-stabilization`) | Notes |
|---|---|---|---|
| `npm run lint` (`eslint frontend`) | **PASS** (exit 0) | **PASS** (exit 0) | 0 errors, 0 warnings |
| `npm run build` (`vite build`) | **PASS** (exit 0, 1.69s) | **PASS** (exit 0, 1.68s) | Pre-existing Vite >500 kB chunk-size warning remains (`index-*.js` ~677 kB due to static assets/deps) |
| `npm run i18n:check` | **FAIL** (exit 1; script added in Step 2) | **PASS** (exit 0; 338/338 keys) | Baseline had 3 missing keys, 3 misplaced keys, 50 untranslated ASCII entries |
| `npm --prefix backend test` | **4/4 PASS** (unsandboxed) | **8/8 PASS** (unsandboxed) | Note: Windows sandbox blocks loopback TCP port binding (`EACCES 127.0.0.1`), so workflow tests run unsandboxed; repository & email transports are mocked in workflow tests |
| `npm run preview` SPA check | Served 404 (missing `frontend` arg in root `package.json`) | **PASS** (200 HTML shell on all routes) | Fixed `"preview"` script in `package.json` |

---

## 8.3 Per-Requirement Breakdown

### REQ 5 — Authentication & Dashboard Behavior (Foundation)

1. **Problems found:**
   - `backend/src/modules/auth/auth.service.js` (`login`): skipped `bcrypt.compare` when user was not found, creating a timing side-channel (~200ms vs ~1ms) for email enumeration (Medium).
   - `backend/src/modules/auth/auth.service.js` (`resendOtp`): non-atomic `updateUser` allowed concurrent requests to race past the 60s cooldown or miscount `resends` (Medium).
   - `backend/src/modules/auth/auth.service.js` (`verifyEmail`): after 5 failed attempts cleared `emailVerificationOtp = null`, a 6th attempt returned `400 OTP_EXPIRED` instead of `429 OTP_ATTEMPTS_EXCEEDED` (Low).
   - `backend/src/middleware/error-handler.js`: `express.json` `SyntaxError` (`entity.parse.failed`) and `PayloadTooLargeError` (`entity.too.large`) fell through to `500 INTERNAL_SERVER_ERROR` (Medium).
   - `backend/src/app.js` & `backend/src/config/cors.js`: missing COOP/CORP/Origin-Agent-Cluster/API CSP headers; `allowedOrigins` did not strip `'*'` if configured alongside `credentials: true` (Low).
   - `frontend/src/lib/axiosClient.js`: attached `Authorization` header on public/auth routes and did not exclude auth/OTP endpoints from firing `SESSION_INVALIDATED_EVENT` on 401 (High).
   - `frontend/src/context/AuthContext.jsx`: no `storage` event listener for cross-tab logout/login sync; `validateSavedSession` cleared the session even on transient 5xx/network outages (Medium).
   - `frontend/src/pages/Login.jsx` & `ProtectedRoute.jsx`: `Login.jsx` ignored `location.state?.from`; `ProtectedRoute` dropped query string and hash (High).
   - `frontend/src/data/dashboardData.js` & `frontend/src/dashboard/DashboardPlaceholder.jsx`: `mockDashboardData` omitted `upcomingExams`/`notifications`; `DashboardPlaceholder` ignored outlet `isLoading`/`error`/`refetch` states and `/dashboard/profile` did not display user info (Medium).
2. **Root cause:** Incremental Phase 1 additions left error-handler edge cases, timing guards, cross-tab events, redirect-target forwarding, and placeholder outlet wiring incomplete.
3. **What I changed:**
   - Added `DUMMY_PASSWORD_HASH` comparison on missing user in `login`, atomic `updateEmailVerificationResendIfCurrent` in `auth.repository.js`/`auth.service.js`, and explicit post-lockout `429 OTP_ATTEMPTS_EXCEEDED` check in `verifyEmail`.
   - Added `400 INVALID_JSON` and `413 PAYLOAD_TOO_LARGE` handlers in `error-handler.js`, security headers in `app.js` (avoiding adding `helmet` dependency), and wildcard filtering in `cors.js`.
   - Excluded public auth/contact endpoints from `Authorization` injection and 401 invalidation in `axiosClient.js`; wired `getApiErrorMessage` to `i18n.t("errors.<CODE>")`.
   - Added `storage` event sync and 401/403-only session clearing on `/auth/me` restore in `AuthContext.jsx`.
   - Forwarded full `pathname + search + hash` from `ProtectedRoute` and safely redirected back in `Login.jsx` (`getSafeRedirectTarget`).
   - Wired `DashboardPlaceholder` to `useOutletContext()` for skeleton loading and error+retry states, added user profile fields on `/dashboard/profile`, and added explicit empty arrays and `textKey` ticker items in `dashboardData.js`.
4. **Files affected:** `backend/src/app.js`, `backend/src/config/cors.js`, `backend/src/middleware/error-handler.js`, `backend/src/modules/auth/auth.repository.js`, `backend/src/modules/auth/auth.service.js`, `backend/test/auth.workflow.test.js`, `frontend/src/lib/axiosClient.js`, `frontend/src/context/AuthContext.jsx`, `frontend/src/components/ProtectedRoute.jsx`, `frontend/src/pages/Login.jsx`, `frontend/src/pages/VerifyEmail.jsx`, `frontend/src/dashboard/DashboardPlaceholder.jsx`, `frontend/src/dashboard/DashboardLayout.jsx`, `frontend/src/dashboard/NotificationTicker.jsx`, `frontend/src/data/dashboardData.js`.
5. **Verification:** `auth.workflow.test.js` (including 400 malformed JSON, 413 oversized payload, 429 post-lockout, and unknown vs wrong-password 401 parity), `npm run lint`, `npm run build`.
6. **Known limitations:** `DashboardHome` still uses `mockDashboardData` (with empty `upcomingExams`/`notifications` arrays) until Phase 3 dashboard APIs are built. JWT remains in `localStorage`/`sessionStorage` (see Section 8.7).

### REQ 2 — Password Validation Consistency

1. **Problems found:**
   - `signupSchema` (both backend and frontend) only checked length `>= 8` and `<= 72` UTF-8 bytes, whereas `resetPasswordSchema` also required uppercase, lowercase, digit, and special character (`/[^\p{L}\p{N}\s]/u`) (High).
   - Backend `loginSchema` rejected passwords `> 72` bytes with `400 VALIDATION_ERROR`, risking lockout for legacy passwords (Medium).
   - Backend validation issues lacked stable `code` fields for frontend translation; `Signup.jsx` lacked a live requirements checklist (Medium).
2. **Root cause:** Password rules were duplicated independently across `auth.validation.js` and `validators.js`.
3. **What I changed:**
   - Created `backend/src/modules/auth/password-policy.js` as the single backend rule source (`MIN_LENGTH: 8`, `MAX_UTF8_BYTES: 72`, uppercase, lowercase, digit, special character, no ASCII control characters) returning `{ code, message }`.
   - Updated `signupSchema` and `resetPasswordSchema` in `auth.validation.js` to share `validateNewPassword` and emit structured `{ path, code, message }` issues; simplified `loginSchema` to non-empty only.
   - Mirrored the exact `.superRefine` logic in `frontend/src/lib/validators.js` using `validation.<CODE>` i18n keys.
   - Added live compact requirements checklist in `Signup.jsx` and localized errors across `Signup.jsx`, `ResetPassword.jsx`, `Login.jsx`, and `ForgotPassword.jsx`.
4. **Files affected:** `backend/src/modules/auth/password-policy.js`, `backend/src/modules/auth/auth.validation.js`, `backend/test/auth.workflow.test.js`, `backend/test/password-policy.test.js`, `frontend/src/lib/validators.js`, `frontend/src/pages/Signup.jsx`, `frontend/src/pages/ResetPassword.jsx`, `frontend/src/pages/Login.jsx`, `frontend/src/pages/ForgotPassword.jsx`, `frontend/src/index.css`.
5. **Verification:** `backend/test/password-policy.test.js` runs 19 boundary/unicode/space/control-char/weak-password cases plus 4 legacy login cases against both backend and frontend schemas simultaneously.
6. **Known limitations:** Frontend and backend cannot import the same physical file due to separate CommonJS/ESM roots, so parity is enforced by `password-policy.test.js`.

### REQ 3 — 404 Routing & Navigation

1. **Problems found:**
   - `frontend/src/App.jsx` lacked a `*` catch-all 404 route and `/dashboard/*` catch-all (High).
   - `/verify-email`, `/forgot-password`, `/verify-reset-otp`, `/reset-password` were not wrapped in `PublicOnlyRoute` (Medium).
   - `Footer.jsx` used `<a href="#...">`, which broke section navigation when clicked off `/` (Medium).
   - `Navbar.jsx` contained an empty `<button aria-label={t("nav.search")}>` with no icon or click handler (Low).
   - No `vercel.json` or `_redirects` existed for production SPA fallback, and `package.json` `"preview"` omitted `frontend` root (High).
2. **Root cause:** Initial router setup only mapped happy-path routes and root-relative footer anchors.
3. **What I changed:**
   - Created `frontend/src/pages/NotFound.jsx` (standalone and `embedded` dashboard modes) with links to Home, Dashboard (when authenticated), or Login (when logged out).
   - Added `*` and `/dashboard/*` routes in `App.jsx` and wrapped verification/recovery routes in `PublicOnlyRoute`.
   - Updated `Footer.jsx` to route through `navigate("/", { state: { scrollTo } })` off home; removed dead search button in `Navbar.jsx`; localized `FeaturePage.jsx`.
   - Added `frontend/vercel.json` and `frontend/public/_redirects`; fixed `"preview"` script in `package.json`.
4. **Files affected:** `frontend/src/pages/NotFound.jsx`, `frontend/src/App.jsx`, `frontend/src/components/Footer.jsx`, `frontend/src/components/Navbar.jsx`, `frontend/src/pages/FeaturePage.jsx`, `frontend/vercel.json`, `frontend/public/_redirects`, `package.json`.
5. **Verification:** Verified `vite preview` returns HTTP 200 with HTML shell on `/`, `/login`, `/dashboard`, `/dashboard/profile`, `/exams`, and `/nonexistent-page`; verified backend `/api/xyz` returns `404 application/json`.
6. **Known limitations:** Production host is not explicitly configured in repo; both Vercel (`frontend/vercel.json`) and Netlify/Cloudflare (`frontend/public/_redirects`) configs are provided.

### REQ 4 — Contact Form Backend & Integration

1. **Problems found:**
   - `frontend/src/components/Contact.jsx` used a `setTimeout` stub, referenced missing keys `contact.sending` and `contact.successToast`, and had no honeypot or 429 UI state (High).
   - No `POST /api/contact` endpoint, validation, sanitization, rate limit, email template, or `ContactMessage` model existed (High).
2. **Root cause:** Contact form was left as a frontend-only prototype from Phase 1.
3. **What I changed:**
   - Added `ContactMessage` model to `backend/prisma/schema.prisma` and non-destructive migration `20261204040500_add_contact_message/migration.sql` (with RLS enabled); regenerated Prisma Client.
   - Built `backend/src/modules/contact/*` (`routes`, `controller`, `validation`, `repository`, `service`) implementing strict field bounds, unknown-field rejection, CR/LF header-injection rejection, control-char stripping, SHA-256 IP hashing, `website` honeypot (silent 200), IP rate limit (`5 / 15min`), DB persistence with `EMAIL_FAILED` tolerance, and DB-outage email fallback.
   - Added `sendContactNotification` in `email.service.js` and `templates/email/contact-notification.html` with HTML escaping, `EMAIL_FROM` sender, and `replyTo` set to submitter email.
   - Wired `Contact.jsx` to `api.post("/contact", ...)` with idle/loading/success/error/429 states.
4. **Files affected:** `backend/prisma/schema.prisma`, `backend/prisma/migrations/20261204040500_add_contact_message/migration.sql`, `backend/src/modules/contact/*`, `backend/src/services/email.service.js`, `backend/src/templates/email/contact-notification.html`, `backend/src/app.js`, `.env.example`, `backend/.env.example`, `frontend/src/components/Contact.jsx`, `backend/test/contact.workflow.test.js`, `backend/test/password-reset-email.test.js`.
5. **Verification:** `contact.workflow.test.js` and `password-reset-email.test.js` pass (mocking DB repo and Nodemailer transport).
6. **Known limitations:** `DIRECT_URL` (`:5432`) returned `P1001` from this machine (likely IPv6-only direct host), so `prisma migrate deploy` must still be run against Supabase (see Section 8.6). Real Zoho SMTP delivery was not triggered in automated tests.

### REQ 1 — Complete Tamil Translations (Final Sweep)

1. **Problems found:**
   - `ta.json` left all 62 `dashboard.*` keys in English, placed `rotatingWord1..3` under `nav` instead of `hero`, and contained `(டெமோ)` in `auth.loggedIn` and `auth.accountCreated` (Critical/High).
   - `VerifyEmail.jsx`, `ForgotPassword.jsx`, `VerifyResetOtp.jsx`, `ResetPassword.jsx`, `PasswordResetLayout.jsx`, `AuthExperience.jsx`, `ProtectedRoute.jsx`, `PublicOnlyRoute.jsx`, `FeaturePage.jsx`, and `LanguageSwitcher.jsx` contained hardcoded English strings (High).
   - `index.html`/`index.css` did not load `Noto Sans Tamil`; `i18n/index.js` did not sync `<html lang>` when `LanguageSwitcher` wasn't mounted; auth/dashboard pages lacked a language switcher (Medium).
2. **Root cause:** Phase 1 added auth/recovery/dashboard pages after the initial home-page translation pass.
3. **What I changed:**
   - Standardized i18n setup in `frontend/src/i18n/index.js` (`<html lang>` sync, normalized `en`/`ta`, dev missing-key warnings), added `Noto Sans Tamil` in `index.html` and `index.css`, and added `frontend/scripts/check-i18n-parity.mjs`.
   - Translated all remaining components/pages, added `<LanguageSwitcher />` to `AuthExperience`, `VerifyEmail`, `PasswordResetLayout`, and `DashboardHeader`, localized `StatCard` and `date.js` (`ta-IN`/`en-IN`), tightened `Navbar` spacing for longer Tamil labels, and brought `en.json` & `ta.json` to 338/338 parity.
4. **Files affected:** `frontend/index.html`, `frontend/src/index.css`, `frontend/src/i18n/index.js`, `frontend/src/i18n/locales/en.json`, `frontend/src/i18n/locales/ta.json`, `frontend/scripts/check-i18n-parity.mjs`, `package.json`, and all auth/recovery/verify/nav/dashboard components listed in Section 8.4.
5. **Verification:** `npm run i18n:check` reports 338/338 keys, 0 missing, 0 extra, 0 empty, 0 placeholder mismatches, 0 untranslated ASCII entries; `npm run lint` and `npm run build` pass.
6. **Known limitations:** Live visual inspection in a real mobile/desktop browser across every Tamil screen was not run in this CLI session (see Section 8.13).

---

## 8.4 Complete File Change Log

| File path | Action | What changed | Why it changed | Req | Risk |
|---|---|---|---|---|---|
| `package.json` | Modified | Added `i18n:check` script; fixed `preview` to pass `frontend` root | Enable parity check and fix `vite preview` 404 | REQ 1, 3 | Low |
| `.env.example` | Modified | Documented `CONTACT_TO_EMAIL` placeholder | Support configurable contact recipient | REQ 4 | Low |
| `backend/.env.example` | Modified | Documented `CONTACT_TO_EMAIL` placeholder | Keep backend env template complete | REQ 4 | Low |
| `backend/prisma/schema.prisma` | Modified | Added `ContactMessage` model | Persist contact submissions | REQ 4 | Med |
| `backend/prisma/migrations/20261204040500_add_contact_message/migration.sql` | Created | Non-destructive `CREATE TABLE "ContactMessage"` + index + RLS | Follow existing Prisma migration workflow | REQ 4 | Med |
| `backend/src/app.js` | Modified | Added COOP/CORP/Origin-Agent-Cluster/API CSP headers; mounted `/api/contact` | Security hardening & contact route | REQ 5, 4 | Low |
| `backend/src/config/cors.js` | Modified | Filtered out `'*'` from `allowedOrigins` | Prevent wildcard+credentials misconfig | REQ 5 | Low |
| `backend/src/middleware/error-handler.js` | Modified | Handled `entity.parse.failed` (400) and `entity.too.large` (413) | Return accurate JSON 400/413 instead of 500 | REQ 5 | Low |
| `backend/src/modules/auth/auth.repository.js` | Modified | Added `updateEmailVerificationResendIfCurrent` | Atomic OTP resend claim | REQ 5 | Med |
| `backend/src/modules/auth/auth.service.js` | Modified | Constant-time login dummy compare, atomic resend, 429 post-lockout check | Prevent timing enumeration & resend races | REQ 5 | Med |
| `backend/src/modules/auth/password-policy.js` | Created | Single authoritative password policy & structured issue generator | Avoid duplicating rules across schemas | REQ 2 | Med |
| `backend/src/modules/auth/auth.validation.js` | Modified | Applied `password-policy.js` to signup & reset; added `code`s; removed >72B limit on login | Unify password rules & protect legacy logins | REQ 2 | Med |
| `backend/src/modules/contact/contact.validation.js` | Created | Strict Zod-like schema, unknown-field & CR/LF rejection, control-char stripping | Dedicated contact module matching `auth/` | REQ 4 | Low |
| `backend/src/modules/contact/contact.repository.js` | Created | Prisma persistence helpers for `ContactMessage` | Separate DB layer matching `auth/` | REQ 4 | Low |
| `backend/src/modules/contact/contact.service.js` | Created | Honeypot handling, SHA-256 IP hash, DB+email orchestration & fallbacks | Separate service layer matching `auth/` | REQ 4 | Med |
| `backend/src/modules/contact/contact.controller.js` | Created | Express handler returning 200 (honeypot) / 201 `{ data: { message } }` | Separate controller layer matching `auth/` | REQ 4 | Low |
| `backend/src/modules/contact/contact.routes.js` | Created | `POST /` with `rateLimit` (5/15m) + `validate` | Separate route layer matching `auth/` | REQ 4 | Low |
| `backend/src/services/email.service.js` | Modified | Added `sendContactNotification` with `escapeHtml`, `sanitizeHeaderValue`, `replyTo` | Reuse existing Nodemailer/Zoho transport | REQ 4 | Med |
| `backend/src/templates/email/contact-notification.html` | Created | Branded HTML email template for support inquiries | Separate email template matching `verify-email.html` | REQ 4 | Low |
| `backend/test/auth.workflow.test.js` | Modified | Added resend mock, compliant password, 400/413/429/login-parity assertions | Verify hardened auth behavior | REQ 5, 2 | Low |
| `backend/test/password-policy.test.js` | Created | 19-case frontend/backend parity & 4 legacy-login tests | Guarantee zero divergence between schemas | REQ 2 | Low |
| `backend/test/contact.workflow.test.js` | Created | Validation, injection, honeypot, email-outage, 503, and 429 rate-limit tests | Verify `POST /api/contact` end-to-end | REQ 4 | Low |
| `backend/test/password-reset-email.test.js` | Modified | Added `sendContactNotification` HTML-escaping & `replyTo` test | Verify XSS/injection safety in email service | REQ 4 | Low |
| `frontend/index.html` | Modified | Added `Noto Sans Tamil` font family | Ensure Tamil script renders properly | REQ 1 | Low |
| `frontend/src/index.css` | Modified | Added `"Noto Sans Tamil"` fallback, `.font-tamil`, compact password checklist styles | Support Tamil typography and signup checklist | REQ 1, 2 | Low |
| `frontend/public/_redirects` | Created | `/* /index.html 200` SPA fallback | Support Netlify/Cloudflare direct URL refresh | REQ 3 | Low |
| `frontend/vercel.json` | Created | Rewrite `/(.*)` -> `/index.html` | Support Vercel direct URL refresh | REQ 3 | Low |
| `frontend/scripts/check-i18n-parity.mjs` | Created | Zero-dependency key/placeholder/empty/ASCII parity checker | Enforce `en`/`ta` parity without new packages | REQ 1 | Low |
| `frontend/src/i18n/index.js` | Modified | Normalized `en`/`ta`, `<html lang>` sync, dev missing-key warning | Consistent language persistence across all routes | REQ 1 | Low |
| `frontend/src/i18n/locales/en.json` | Modified | Added `common`, `verifyEmail`, `passwordReset`, `validation`, `errors`, `notFound`, `featurePage`, `contact.*`, `dashboard.*` keys | Complete structured English catalog | REQ 1–5 | Low |
| `frontend/src/i18n/locales/ta.json` | Modified | Translated all 338 keys into Tamil; fixed `hero.rotatingWord*` and `(டெமோ)` | Zero-gap Tamil translation | REQ 1–5 | Low |
| `frontend/src/lib/axiosClient.js` | Modified | Excluded public auth/contact routes from `Authorization` & 401 invalidation; translated API errors by code | Prevent spurious logouts and localize server errors | REQ 5, 1 | Med |
| `frontend/src/lib/validators.js` | Modified | Unified `newPasswordSchema`, tightened `contactSchema`, used `validation.<CODE>` keys | Exact frontend/backend rule & error parity | REQ 2, 4, 1 | Med |
| `frontend/src/lib/date.js` | Modified | Normalized `"ta"` -> `"ta-IN"`, `"en"` -> `"en-IN"` | Locale-accurate date formatting | REQ 1 | Low |
| `frontend/src/context/AuthContext.jsx` | Modified | Added `storage` event cross-tab sync; cleared session on 401/403 only during `/auth/me` | Cross-tab logout and transient-outage resilience | REQ 5 | Med |
| `frontend/src/App.jsx` | Modified | Wrapped verification/recovery in `PublicOnlyRoute`; added `*` and `/dashboard/*` 404 routes | Complete route protection and 404 coverage | REQ 3 | Med |
| `frontend/src/components/ProtectedRoute.jsx` | Modified | Preserved `pathname + search + hash` in `state.from`; localized loading text | Return user to exact requested URL after login | REQ 5, 3, 1 | Low |
| `frontend/src/components/PublicOnlyRoute.jsx` | Modified | Localized loading text | Complete Tamil translation | REQ 1 | Low |
| `frontend/src/components/AuthExperience.jsx` | Modified | Localized headings/titles/aria-labels; added `<LanguageSwitcher />` | Translate auth shell and allow switching on login/signup | REQ 1 | Low |
| `frontend/src/components/PasswordResetLayout.jsx` | Modified | Localized copy via `sectionLabelKey`; added `<LanguageSwitcher />` | Translate recovery shell and allow language switching | REQ 1 | Low |
| `frontend/src/components/LanguageSwitcher.jsx` | Modified | Localized aria-labels; removed redundant `<html lang>` effect | Centralize `<html lang>` in `i18n/index.js` | REQ 1 | Low |
| `frontend/src/components/Navbar.jsx` | Modified | Removed dead search button; localized `Dashboard` & `Account`; adjusted Tamil spacing | Fix dead UI control and prevent nav wrapping | REQ 3, 1 | Low |
| `frontend/src/components/Footer.jsx` | Modified | Fixed section links (`#about`, etc.) to navigate to `/` first when off home | Fix broken footer anchor links on subpages | REQ 3 | Low |
| `frontend/src/components/About.jsx` | Modified | Localized image `alt` text | Translate alt attribute | REQ 1 | Low |
| `frontend/src/components/Contact.jsx` | Modified | Wired `POST /api/contact`, honeypot, loading/success/error/429 UI states | Complete functional contact form | REQ 4, 1 | Med |
| `frontend/src/pages/NotFound.jsx` | Created | Translated 404 page (standalone + embedded) with Home/Dashboard/Login links | Handle unknown URLs cleanly | REQ 3, 1 | Low |
| `frontend/src/pages/Login.jsx` | Modified | Redirected to safe `state.from`; passed `unverifiedLogin` flag; localized all strings | Honor intended URL after login & translate UI | REQ 5, 1 | Med |
| `frontend/src/pages/Signup.jsx` | Modified | Added live password checklist & localized all strings/errors | Mirror unified password policy & translate UI | REQ 2, 1 | Med |
| `frontend/src/pages/VerifyEmail.jsx` | Modified | Added unverified-login banner, `<LanguageSwitcher />`, and localized all strings | Improve unverified UX & translate UI | REQ 5, 1 | Low |
| `frontend/src/pages/ForgotPassword.jsx` | Modified | Localized all strings, placeholders, hints, title, and errors | Complete Tamil translation | REQ 1, 2 | Low |
| `frontend/src/pages/VerifyResetOtp.jsx` | Modified | Localized all strings, `<Trans>` interpolation, aria-labels, and title | Complete Tamil translation | REQ 1 | Low |
| `frontend/src/pages/ResetPassword.jsx` | Modified | Localized all strings, strength labels, checklist, title, and errors | Complete Tamil translation | REQ 1, 2 | Low |
| `frontend/src/pages/FeaturePage.jsx` | Modified | Localized back link, module-not-found state, and protected notice | Complete Tamil translation | REQ 3, 1 | Low |
| `frontend/src/dashboard/DashboardHeader.jsx` | Modified | Added `<LanguageSwitcher />` | Allow language switching inside dashboard | REQ 1 | Low |
| `frontend/src/dashboard/DashboardLayout.jsx` | Modified | Localized `document.title` | Complete Tamil translation | REQ 5, 1 | Low |
| `frontend/src/dashboard/DashboardPlaceholder.jsx` | Modified | Wired outlet loading/error+retry, `/dashboard/profile` user details, search empty states | Consistent dashboard states across all routes | REQ 5 | Low |
| `frontend/src/dashboard/NotificationTicker.jsx` | Modified | Supported `item.textKey` translation | Translate live ticker items | REQ 5, 1 | Low |
| `frontend/src/dashboard/StatCard.jsx` | Modified | Used `Intl.NumberFormat` with active locale | Locale-aware number formatting | REQ 1 | Low |
| `frontend/src/data/dashboardData.js` | Modified | Added `upcomingExams: []`, `notifications: []`, and `textKey` ticker entries | Explicit empty state data & translated ticker | REQ 5, 1 | Low |

---

## 8.5 Behavior Changes and API Contract Changes

- **User-facing behavior changes:**
  - Logging in after being redirected from a protected URL (e.g., `/exams` or `/dashboard/profile`) now returns the user to that exact URL instead of always landing on `/dashboard`.
  - Unverified users redirected from Login to `/verify-email` now see a clear banner instructing them to verify or request a new code.
  - Logging out in one browser tab now logs out other open tabs immediately via `localStorage` `storage` sync.
  - Signup now enforces the full password policy (uppercase, lowercase, digit, special char, 8–72 UTF-8 bytes) with a live requirements checklist.
  - Unknown routes show a translated 404 page; authenticated users visiting `/verify-email` or password-reset routes redirect to `/dashboard`.
  - Contact form submits to the backend with loading/success/error/429 states instead of a fake timer.
- **API changes:**
  - **New endpoint:** `POST /api/contact`
    - Request body: `{ name, email, subject, message, website? }` (unknown fields rejected; CR/LF in `name`/`email`/`subject` rejected).
    - Responses: `201` `{ data: { message } }` (normal submit), `200` `{ data: { message } }` (honeypot triggered), `400` `{ error: { code: 'VALIDATION_ERROR', message, details } }`, `429` `{ error: { code: 'CONTACT_RATE_LIMITED', message, details: { retryAfterSeconds } } }`, `503` `{ error: { code: 'CONTACT_DELIVERY_FAILED', message } }`.
  - **Validation issue enhancement (backward compatible):** Issues in `error.details[]` on auth and contact endpoints now include a stable `code` property alongside `path` and `message`, mapped by the frontend to `validation.<CODE>` i18n keys.
  - **Error handler responses (backward compatible):** Malformed JSON returns `400 INVALID_JSON` and >10kb payloads return `413 PAYLOAD_TOO_LARGE` instead of `500 INTERNAL_SERVER_ERROR`.
  - **Backend `error.code` -> frontend `errors.<CODE>`:** All auth, OTP, reset, contact, rate-limit, and HTTP transport codes are mapped in `en.json` and `ta.json` under `errors.*`.

---

## 8.6 Database and Migration Notes

- **Schema change:** Added `ContactMessage` model (`id`, `name`, `email`, `subject`, `message`, `status`, `ipHash`, `userAgent`, `createdAt`, plus index on `createdAt`) in `backend/prisma/schema.prisma`.
- **Migration:** `backend/prisma/migrations/20261204040500_add_contact_message/migration.sql` (additive `CREATE TABLE`, `CREATE INDEX`, and `ALTER TABLE "ContactMessage" ENABLE ROW LEVEL SECURITY`). No existing tables or columns were altered or dropped.
- **Supabase status:** `prisma migrate status` connected to `DIRECT_URL` (`db.<ref>.supabase.co:5432`) and failed with `P1001` (likely IPv6-only direct host unreachable from this network), while `DATABASE_URL` pooler succeeded (`DB_OK`) and showed prior migrations `20261112124126_init` and `20261115190000_add_password_reset_session` applied.
- **Safe apply steps for Supabase:**
  1. From an environment with direct IPv6 access (or by temporarily pointing `DIRECT_URL` to Supabase's **Session Pooler** URI on port `5432`), run inside `backend/`:
     ```powershell
     npx prisma migrate deploy
     npx prisma migrate status
     ```
  2. **Rollback plan:** Since the migration only creates a new table (`ContactMessage`) with no foreign keys to existing tables, rollback (if ever needed) is simply `DROP TABLE IF EXISTS "ContactMessage";` and removing its row from `_prisma_migrations`.

---

## 8.7 Security Changes

- **Fixed / Hardened:**
  - **Timing side-channel in `login` (Medium):** Added dummy `bcrypt.compare` at `PASSWORD_HASH_ROUNDS` (12) when email does not exist, matching real password check timing. Verified by code inspection and response parity test.
  - **Resend OTP race condition (Medium):** Replaced unconditional `updateUser` with atomic `updateEmailVerificationResendIfCurrent` (`updateMany` conditioned on `emailVerificationLastSentAt` and `emailVerificationResends`).
  - **Header injection & XSS in contact emails (High):** Explicitly rejected `\r`/`\n` in `name`/`email`/`subject`, stripped ASCII control characters, HTML-escaped all fields in `contact-notification.html`, used `EMAIL_FROM` for `from` and submitter email for `replyTo`. Verified by unit and workflow tests.
  - **CORS wildcard guard & security headers (Low):** Stripped `'*'` from `allowedOrigins`; added `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, `Origin-Agent-Cluster`, and strict API `Content-Security-Policy` in `app.js`.
  - **Body parser error handling (Medium):** Returned `400 INVALID_JSON` and `413 PAYLOAD_TOO_LARGE` instead of `500`.
- **Deliberately NOT changed:**
  - **JWT storage in `localStorage` / `sessionStorage`:** Kept unchanged per Phase 2 instructions. Storing JWTs in Web Storage exposes them to XSS if any script-injection vulnerability arises. **Recommendation for Phase 3:** Migrate to `HttpOnly`, `Secure`, `SameSite=Lax` cookies issued by the backend with CSRF protection (or short-lived in-memory access token + `HttpOnly` refresh cookie).
- **Section 4 Security Checklist:**
  - [x] No secrets in frontend bundles, repo files, logs, or API responses (`frontend/dist` scanned clean).
  - [x] Passwords hashed (`bcrypt` rounds 12), never logged/returned; OTPs crypto-random (`randomInt`), hashed (`bcrypt` rounds 10), time-limited, single-use, attempt-limited (5).
  - [x] JWT secret from `JWT_SECRET`, expiry enforced, `HS256` pinned on verify, `{ sub }` only in payload.
  - [x] Rate limiting on signup, verify, resend, login, me, forgot/reset password, and contact (`5 / 15min`).
  - [x] Server-side validation, HTML escaping, CR/LF header-injection rejection.
  - [x] CORS restricted to configured origins (no wildcard with credentials), security headers enabled, `10kb` JSON limit.
  - [x] Generic 500 error responses in production (no stack traces or raw Prisma errors).
  - [x] No user enumeration on login, forgot/verify/reset password, or resend OTP. (Note: `signup` intentionally returns `409 EMAIL_ALREADY_REGISTERED` to match existing UX; documented tradeoff.)
  - [x] All Prisma queries use the ORM (only `/api/test-db` uses tagged-template `SELECT 1`).

---

## 8.8 Translation Report

- **Key audit & parity:**
  - Baseline: 133 keys (`3` missing in `ta`, `3` misplaced in `ta.nav`, `50` untranslated ASCII strings in `ta`, plus `~80+` hardcoded strings across JSX/JS).
  - Final: **338 keys in `en.json` and 338 keys in `ta.json`**, **0 missing**, **0 extra**, **0 empty**, **0 placeholder mismatches**, **0 untranslated ASCII strings**.
- **New/expanded key groups:** `common` (4), `nav` (+3), `about` (+1), `contact` (+6), `auth` (+25), `verifyEmail` (21), `passwordReset` (43), `validation` (20), `errors` (31), `dashboard` (+11, all 62 existing keys translated), `notFound` (7), `featurePage` (4).
- **Tamil strings recommended for human review:**
  - `dashboard.pageTitle` / `nav.dashboard` / `notFound.dashboardBtn` — uses `"டாஷ்போர்டு"` (common transliteration) vs pure Tamil `"முகப்புப் பலகை"`.
  - `verifyEmail.resendBtn` / `passwordReset.*.submitBtn` — uses `"OTP"` acronym (`"மீண்டும் OTP அனுப்பு"`, `"OTP அனுப்பு"`) for aspirant familiarity; confirm if `"ஒருமுறைக் குறியீடு"` is preferred everywhere.
  - `auth.loginHeroHeadline` (`"நோக்கமுள்ள வாழ்விற்கு இன்னும் ஒரு படி அருகில்."`) & `passwordReset.layout.*` — literary/aspirational taglines worth native tone review.
  - `errors.*` rate-limit messages — formal phrasing (`"குறுகிய நேரத்தில் பல..."`) worth quick QA.
- **UI layout adjustments:** Added `Noto Sans Tamil` in `index.html`/`index.css`, updated `Navbar.jsx` desktop link spacing (`gap-5 xl:gap-8`, `whitespace-nowrap`) and `shrink-0` on brand/actions, and added `<LanguageSwitcher />` to `AuthExperience`, `VerifyEmail`, `PasswordResetLayout`, and `DashboardHeader`.

---

## 8.9 Dependencies and Configuration

- **Dependencies:** **No dependency changes** (zero packages added, removed, or upgraded).
- **Environment variables (names only):**
  - New optional backend variable: `CONTACT_TO_EMAIL` (falls back to `SUPPORT_EMAIL` -> `EMAIL_USER` -> `SMTP_USER` if omitted). Documented in `.env.example` and `backend/.env.example`.
  - Existing variables relied upon: `VITE_API_URL`, `PORT`, `NODE_ENV`, `TRUST_PROXY`, `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `FRONTEND_URL`, `FRONTEND_ORIGINS`, `EMAIL_HOST`, `EMAIL_PORT`, `SMTP_SECURE`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM`.
- **Deployment configuration:** Added `frontend/vercel.json` and `frontend/public/_redirects` for SPA fallback routing; updated root `package.json` `"preview"` script.

---

## 8.10 Testing Evidence

| Test | Steps / Command | Expected | Actual | Pass / Fail |
|---|---|---|---|---|
| i18n parity check | `npm run i18n:check` | 0 missing, 0 extra, 0 empty, 0 mismatches | 338/338 keys, 0 gaps, exit 0 | **PASS** |
| Frontend ESLint | `npm run lint` | 0 errors/warnings | Exit 0, clean | **PASS** |
| Production build | `npm run build` | Clean build in `frontend/dist` | Built in 1.68s, exit 0 | **PASS** |
| Bundle secret scan | PowerShell `Select-String` on `frontend/dist` | 0 secret names/hosts | 0 matches | **PASS** |
| Backend test suite | `npm --prefix backend test` (unsandboxed) | All tests pass | 8/8 passed (auth, password-policy, contact, email) | **PASS** |
| Backend JSON 404 & DB | Node probe `/api/xyz` and `/api/test-db` | 404 JSON + 200 DB OK | `404 NOT_FOUND` JSON; `200` `SELECT 1` | **PASS** |
| Vite preview SPA fallback | Node `vite.preview({ root: "frontend" })` across 6 routes | 200 HTML shell on all routes | All 6 routes returned 200 + `<div id="root">` | **PASS** |

*Not tested live in this session:* Real Zoho SMTP delivery to an inbox, Supabase `prisma migrate deploy` (blocked by `P1001` on `DIRECT_URL` `:5432`), and interactive multi-viewport browser clicks/Tamil overflow visual check.

---

## 8.11 Decision Log

1. **Kept manual security headers in `app.js` instead of installing `helmet`:** Avoided adding a new dependency per Rule 4 while covering COOP, CORP, Origin-Agent-Cluster, and strict API CSP.
2. **Kept `localStorage`/`sessionStorage` token storage:** Explicitly preserved per REQ 5 guidance; documented XSS risk and HttpOnly cookie upgrade path.
3. **Graceful DB fallback in `contact.service.js`:** If `ContactMessage` insert fails (e.g., before migration is applied on Supabase), the service still attempts Zoho email notification so the contact form does not break; once migrated, email failures leave `EMAIL_FAILED` records safely in DB.
4. **Separate `password-policy.js` (CJS) and `validators.js` (ESM) verified by automated parity test:** Avoided restructuring `package.json` workspace/module types while guaranteeing identical validation across 19+ test cases.

---

## 8.12 Remaining Issues and Recommendations

1. **Apply `ContactMessage` migration on Supabase** using `DIRECT_URL` (or Session Pooler `:5432`) via `prisma migrate deploy`.
2. **Phase 3 Dashboard API:** Replace `mockDashboardData` in `useDashboardData.js` with real authenticated backend endpoints for upcoming exams, notifications, saved exams, eligibility, and profile updates.
3. **Token Storage Upgrade:** Move JWT to `HttpOnly` cookies with CSRF tokens.
4. **Bundle Code Splitting:** Lazy-load dashboard and auth routes (`React.lazy`) to bring the main JS chunk below Vite's 500 kB warning threshold.
5. **Distributed Rate Limiting:** Replace in-memory `Map` rate limiter with Redis/Upstash if deploying multiple backend instances.

---

## 8.13 Manual Review Checklist for You

1. [ ] Set `CONTACT_TO_EMAIL` in `backend/.env` (optional; otherwise defaults to `EMAIL_USER`).
2. [ ] Run `npx prisma migrate deploy` from `backend/` on an environment that can reach Supabase `:5432` (or via Session Pooler `DIRECT_URL`) to create the `ContactMessage` table.
3. [ ] Start backend (`npm run server:dev`) and frontend (`npm run dev`), submit the Contact form, and confirm the notification arrives in your Zoho inbox.
4. [ ] Test Signup -> OTP email -> Verify -> Login -> `/exams` redirect-back -> Refresh -> Cross-tab Logout in the browser.
5. [ ] Switch language to Tamil (`தமிழ்`) on Home, Login/Signup, Verify Email, Password Reset, Dashboard, and `/unknown-404` on desktop & mobile viewports; review the Tamil strings listed in Section 8.8.
6. [ ] Verify `vercel.json` (Vercel) or `_redirects` (Netlify) matches your chosen frontend hosting provider before merging `phase-2-stabilization` into `main`.
