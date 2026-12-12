# CadetX — FYP Viva Preparation Guide

**Project:** CadetX — Army Officer (PMA Long Course) & ISSB Preparation Platform
**Stack:** React 18 + Vite (frontend) · Node.js + Express 4 (backend) · MongoDB + Mongoose 8 (database)
**Scope of this guide:** the code in this repository on branch `main` (commit `c8accc9` plus the modular-MVC folder restructure).

> **Read this first: the honest "AI" position.**
> The project has **exactly one AI feature**: the **AI personalised fitness plan** inside Initials → Physical Fitness (section 3.9a). It calls a large language model through the **OpenRouter API** (free models) from the backend, and the answer is validated with a Zod schema before it is saved or shown.
> There is **no** machine-learning model trained by us, no AI evaluation of tests, interviews or fitness videos, and no chat assistant. The words "AI Assistant", "AI Guidance" and "AI Performance Evaluation" on the landing page (`frontend/src/modules/home/views/LandingPage.jsx`) are planned features; their buttons simply open the sign-in screen.
> Everything else is **deterministic, rule-based**: the PDF-to-MCQ parser, the eligibility rules engine, the practice scheduler and scorer, and the fitness readiness check that feeds the AI. **Do not claim AI evaluation exists.**

---

## Table of Contents

1. Project Architecture & Tech Stack Overview
2. Completed & Fully Working Modules
3. Complete Function & Code Location Index
4. API Routes & Authentication/Authorization Reference
5. Database Schema & Models Breakdown
6. Top 20 Expected Viva Questions & Code-Backed Answers
7. Appendix: Known Gaps (be ready to explain these)

---

## 1. Project Architecture & Tech Stack Overview

### 1.1 High-level architecture

CadetX is a **two-tier web application**: a React single-page app (SPA) talks to a REST API over HTTP using JSON, and the API stores data in MongoDB.

| Layer | Technology | Responsibility |
|---|---|---|
| **Frontend** | React 18.3, Vite 6, Axios 1.7 | UI, client-side routing between screens (state-based, no router library), session restore, idle logout, automatic token refresh |
| **Backend** | Node.js, Express 4.22 | REST API, validation (Zod), authentication (JWT + refresh cookie), role checks, business logic |
| **Database** | MongoDB with Mongoose 8 | 11 collections: users, sessions, OTPs, audit logs, categories, PDFs, MCQ imports, review logs, questions, practice attempts, eligibility assessments |
| **File storage** | Local disk via Multer | Uploaded PDFs saved in `backend/uploads/pdfs` (configurable with `UPLOAD_DIR`) |
| **PDF processing** | `pdfjs-dist` 3.11 | Extracts text from uploaded PDFs so the parser can turn it into MCQs |
| **Email** | Nodemailer (SMTP) | Sends OTP codes; if SMTP is not configured, the code is printed in the backend console (development mode) |
| **Security libraries** | `helmet`, `cors`, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `zod`, `pino-http` | HTTP security headers, CORS allow-list, brute-force limiting, password hashing, tokens, input validation, request logging with secrets redacted |
| **Google sign-in** | Google Identity Services + `google-auth-library` | "Continue with Google": the backend verifies Google's ID token |
| **AI (LLM)** | OpenRouter chat-completions API (free models), called with `fetch` from `shared/services/openrouter.js` | Writes the personalised fitness plan only (see 3.9a) |

### 1.2 Request lifecycle (applies to every API call)

```
React component
  → module API file (e.g. mcq.api.js) → shared/services/client.js (Axios instance)
      request interceptor adds  Authorization: Bearer <accessToken>
  → Express app.js: helmet → cors → express.json(100kb) → cookieParser → pino-http logger
  → feature router (e.g. /api/admin/mcqs)
      → requireAuth (verify JWT + check session) → requireRole / requireEligible
      → validate(zodSchema) / validateObjectId()
  → controller → service / helper → Mongoose model → MongoDB
  → JSON response (or error → central errorHandler)
  → Axios response interceptor (on 401: refresh token once and retry the request)
  → React state update → re-render
```

### 1.3 Authentication flow (summary; full detail in Section 4)

* **Access token:** JWT, 15-minute life, held **only in memory** in the browser (`let accessToken` in `frontend/src/shared/services/client.js`), sent as a Bearer header.
* **Refresh token:** random 96-hex-character string in an **httpOnly cookie** `cadetx_refresh` (path `/api/auth`). Only its **SHA-256 hash** is stored in MongoDB (`RefreshToken` collection). It is **rotated** on every refresh.
* **Session limits:** 30 minutes idle and 8 hours maximum. All sessions are invalidated when the server restarts (`SERVER_BOOT_ID`).

### 1.4 Directory structure (modular MVC)

The project uses **MVC inside feature modules**: every feature is its own folder, and inside it the files are split by MVC role.

| MVC role | Backend (Express API) | Frontend (React) |
|---|---|---|
| **Model** | `models/`: Mongoose schemas, the data and its rules | `services/`: API calls; `data/`: constants and static content |
| **View** | JSON responses; the React app is the presentation layer | `views/`: screens; `components/`: reusable pieces; `styles/` |
| **Controller** | `controllers/`: read the request, call services/models, send the response | state and event handlers inside each view |
| Supporting | `routes/` (URL → middleware → controller), `services/` (business logic), `validators/` (Zod schemas), `middleware/` | `index.js`: the module's public exports |

```
CadetX_Phase1/
├── README.md
├── docs/                                this guide (Markdown + PDF)
├── backend/
│   ├── .env.example                     required environment variables
│   ├── package.json                     scripts: dev, start, make-admin, seed
│   ├── scripts/
│   │   ├── make-admin.js                promotes a verified user to admin (CLI)
│   │   └── seed-categories.js           creates default categories (CLI)
│   └── src/
│       ├── server.js                    env check, DB connect, revoke old sessions, seed, listen
│       ├── app.js                       Express app: security middleware + mounts every module's index.js
│       ├── config/db.js                 mongoose.connect()
│       ├── shared/                      code used by all modules
│       │   ├── middleware/              auth.js, requireEligible.js, validate.js, objectId.js, errorHandler.js
│       │   ├── models/AuditLog.js
│       │   └── utils/                   audit.js (write audit entry), httpError.js (error with HTTP status)
│       └── modules/
│           ├── auth/                    register, OTP, login, refresh, logout, password reset
│           │   ├── controllers/         auth.controller.js
│           │   ├── models/              User.js, Otp.js, RefreshToken.js
│           │   ├── routes/              auth.routes.js (rate limiter + validation + controller)
│           │   ├── services/            otp.service.js, token.service.js, mail.service.js
│           │   ├── validators/          auth.schemas.js
│           │   └── index.js
│           ├── admin/                   user list, role change, enable/disable, audit logs
│           │   ├── controllers/         admin.controller.js
│           │   ├── routes/              admin.routes.js
│           │   ├── validators/          admin.schemas.js
│           │   └── index.js
│           ├── eligibility/             PMA eligibility rules engine + stored assessments
│           │   ├── controllers/         eligibility.controller.js
│           │   ├── models/              EligibilityAssessment.js
│           │   ├── routes/              eligibility.routes.js
│           │   ├── services/            eligibility.rules.js (pure rules engine)
│           │   ├── validators/          eligibility.schemas.js
│           │   └── index.js
│           ├── initials/                Academic + Verbal practice, summary
│           │   ├── controllers/         academic.controller.js, verbal.controller.js
│           │   ├── models/              PracticeAttempt.js
│           │   ├── routes/              academic.routes.js, verbal.routes.js
│           │   ├── services/            practice.service.js (shared engine), academic.service.js
│           │   ├── validators/          practice.schemas.js (submitAcademicSchema)
│           │   └── index.js             mounts /summary, /academic, /verbal
│           └── mcq/                     categories, PDF upload, review, question bank
│               ├── controllers/         category, pdf, review, question controllers
│               ├── middleware/          pdf.upload.js (Multer)
│               ├── models/              Category, PDFDocument, MCQImport, ReviewLog, Question
│               ├── routes/              category, pdf, review, question routes
│               ├── seeds/               category.seed.js (default category tree)
│               ├── services/            pdf-mcq.service.js (PDF text extraction + MCQ parser)
│               ├── validators/          review.schemas.js, mcq.validator.js
│               └── index.js             mounts /categories, /admin/pdf, /admin/mcqs, /admin/questions
└── frontend/
    ├── index.html, vite.config.js, package.json
    ├── public/images/                   photos and SVG artwork
    └── src/
        ├── main.jsx                     React root
        ├── App.jsx                      session restore, 30-min idle logout, landing / auth / dashboard switch
        ├── styles.css                   global design system
        ├── shared/
        │   ├── components/ui.jsx        Icon, Spinner, Pill, Stat, Empty, Avatar…
        │   ├── data/assets.js           image paths
        │   └── services/client.js       Axios instance, in-memory access token, refresh-and-retry interceptor
        └── modules/                     each module: views/ components/ services/ data/ styles/ index.js
            ├── home/                    views/LandingPage.jsx (public marketing page)
            ├── auth/                    views/AuthPage.jsx (sign in, register, OTP, forgot/reset password)
            ├── layout/                  views/Dashboard.jsx (sidebar, role menus, eligibility lock)
            ├── candidate/               views/ (Overview, Results, Profile, ISSB), data/, styles/
            ├── eligibility/             views/EligibilityPage, components/ (Form, Report), services/, data/ (constants)
            ├── initials/                views/ (InitialsHub, AcademicPractice, VerbalPractice, FitnessGuide),
            │                            components/ (SectionPractice, PracticeSession, PracticeResultReview),
            │                            services/ (academic.api, verbal.api), data/, styles/
            ├── admin/                   views/ (Overview, Users, Logs), components/LogList, services/admin.api.js
            └── mcq/                     views/ (PDFUpload, MCQReview, QuestionBank, StudyMaterial), services/mcq.api.js
```

**Design principle to mention:** the project combines two ideas.
1. **Feature modules** (auth, admin, eligibility, initials, mcq): each module owns everything it needs and is mounted with one line in `app.js`. Other code uses a module only through its `index.js`.
2. **MVC layers inside each module:** `routes` → `controllers` → `services` → `models`.
   * **Routes** only connect a URL to its middleware and controller.
   * **Controllers** deal with HTTP (the request and the response).
   * **Services** hold the business logic. For example, `eligibility.rules.js` and `practice.service.js` contain no Express code.
   * **Models** are the only layer that talks to MongoDB.
   * The **View** is the React app. The backend returns JSON and never renders HTML.

This is the common "modular MVC" layout for Express APIs. It scales better than one global `controllers/` folder because a feature can be found, changed or removed in one place.

---

## 2. Completed & Fully Working Modules

### 2.1 User-side (candidate) modules

| # | Module | What it does |
|---|---|---|
| U1 | **Landing Page** | Public marketing page with the learning journey, feature sections and "Get Started" buttons that open the sign-in screen. It is static content with no backend calls. |
| U2 | **Registration with Email OTP** | A user registers with name, email and password. A 6-digit OTP (valid 10 minutes, max 5 attempts, 60-second resend cooldown, max 5 sends per hour) is emailed. Entering it verifies the account and logs the user in immediately. |
| U3 | **Login / Logout / Session management** | Email and password login with account lockout (5 failures → 15-minute lock). Also **Continue with Google** (see 3.2a). Uses a 15-minute JWT access token plus a rotating refresh cookie. Sessions end after 30 minutes idle (enforced in both client and server), after 8 hours, on logout or when the server restarts. |
| U4 | **Forgot / Reset Password** | Sends a reset OTP to a verified account. The code is checked, then submitted again with the new password. On reset, every existing session of that user is revoked. |
| U5 | **Eligibility Check (PMA Long Course)** | The candidate enters date of birth, gender, marital status, nationality, domicile, education marks, height, weight, ISSB rejections and academy withdrawal. A rules engine runs 9 checks (age with graduate extension, gender, marital status, nationality, education ≥ 55%, height ≥ 162.5 cm, BMI 17.5–25.5, ≤ 1 ISSB rejection, no withdrawal). The result is saved and shown as a report with Passed/Failed per check. |
| U6 | **Eligibility Lock** | Initials, Academic practice, Verbal practice and ISSB & Training are locked until the latest assessment is "Eligible". Practice APIs enforce this on the **server** (`requireEligible`); the sidebar and Overview cards enforce it on the client. |
| U7 | **Candidate Overview (dashboard home)** | Welcome banner, lock notice, and the 4 selection stages (Initial Selection, ISSB, Final Medical, PMA Kakul) with a Fitness card under Stage 01. |
| U8 | **Initials Hub** | Stage 01 page with 3 clickable stages that open on demand: (1) Computerized MCQ Tests — Verbal, Non-Verbal and Academic cards with question counts, progress bars and Start buttons; (2) Physical Fitness Test — guide to the 5 events; (3) Medical & Interview — medical checks and interview topics. |
| U9 | **Academic Practice (15 MCQs)** | Serves the 15 least-practised published Academic questions (General Knowledge included), with a timer, question navigator, submission and a full answer review with filters. The attempt is stored, and progress and coverage are updated. |
| U10 | **Verbal Intelligence Practice (15 MCQs)** | Same engine and UI as Academic, applied to the Verbal Intelligence category tree. |
| U11 | **Fitness Guide (inside Initials)** | Static guide to the 5 PMA physical test events: 1.6 km run in 8 min, push-ups, sit-ups, chin-ups, ditch crossing. Each has technique, test-day tips, common mistakes and an 8-week plan, in an expandable list. |
| U15 | **AI Personalised Fitness Plan (inside Fitness)** | The candidate enters profile (pre-filled from the Eligibility Check), current results in the 5 events, weeks to the test, days per week, session length, activity level, equipment, injuries and a health-screening question. A rule engine rates each event Not ready / Borderline / Ready against the PMA standard and a safe target; an LLM (OpenRouter) then writes a phased, week-by-week plan. The plan is validated, saved and shown with checkpoints, nutrition, recovery and safety tips. Limited to 5 plans per day. |
| U12 | **Results** | Statistics (sessions, average, best, MCQs covered), a coverage bar per section and the session history, all from `GET /api/initials/summary`. |
| U13 | **ISSB & Training Roadmap** | Static information page covering the 4-day ISSB schedule, Final Medical Board and PMA Kakul terms. |
| U14 | **Profile** | Read-only display of the logged-in user's name, email and role. |

### 2.2 Admin-side modules

| # | Module | What it does |
|---|---|---|
| A1 | **Admin Overview** | Shows user counts, the question pipeline (materials → pending review → approved → rejected, from `GET /api/admin/mcqs/stats`) and recent audit activity. |
| A2 | **User Management** | Lists all users. The admin can change a role (candidate / admin / reviewer) and enable or disable accounts. Safeguards: an admin cannot remove their own admin role or disable their own account, and disabling an account revokes all its sessions. |
| A3 | **PDF → MCQ Upload** | Upload a text-based PDF with a title and category. The server checks the file type and its `%PDF-` signature, rejects duplicates by SHA-256 hash, extracts text with pdf.js, parses numbered questions, A–D options and the answer key, validates every MCQ and queues them for review. |
| A4 | **Study Material** | Lists uploaded PDFs with status (`uploaded/processing/review/completed/failed`) and counts. Deleting one cascades: it removes the file, its MCQ imports, its review logs and its published questions. |
| A5 | **MCQ Review Center** | Paginated queue of extracted MCQs, filterable by document. The admin edits text, options, answer, difficulty, subcategory and explanation, then approves (publishes), rejects (reason required) or uses "Approve all valid". Every action is recorded in `ReviewLog`. |
| A6 | **Question Bank** | Searchable (escaped regex), category-filtered, paginated list of published questions, with delete. Deleting also unlinks the import record and recounts the PDF's approved total. |
| A7 | **Audit Logs** | The last 100 security and admin events (logins, failed logins, registrations, role changes, PDF deletes, bulk approvals, eligibility checks…) with user, IP and time. |
| A8 | **Admin CLI scripts** | `npm run make-admin -- email` promotes a verified user. `npm run seed` creates the default category tree (also runs automatically on server start). |

### 2.3 Not counted as complete (do not claim these)

* **Other AI features** (assistant, AI test/interview/fitness evaluation): landing-page text only. The only real AI feature is the fitness plan (U15).
* **Non-Verbal practice:** the category exists and is counted, but there are no practice routes. The UI shows "Practice opens soon".
* **Reviewer role:** can be assigned, but has no dedicated screens or routes (every admin route requires `admin`).
* **`POST /api/categories`** and **`GET /api/eligibility/history`:** the backend works, but no frontend screen uses them.

---

## 3. Complete Function & Code Location Index

> All backend paths are relative to `backend/src/`, and frontend paths to `frontend/src/`. Line numbers refer to the current (MVC-restructured) code.

### 3.1 Registration + Email OTP verification

* **Exact file paths**
  * **Frontend:** `modules/auth/views/AuthPage.jsx` → `run()` (line 62, modes `register` and `verify-register`), `resend()` (line 112)
  * **Route:** `modules/auth/routes/auth.routes.js` lines 20–22
  * **Validation:** `modules/auth/validators/auth.schemas.js` → `registerSchema`, `verifyOtpSchema`, `resendOtpSchema`
  * **Controller:** `modules/auth/controllers/auth.controller.js` → `register()` (line 29), `verifyOtpController()` (line 55), `resendOtp()` (line 81)
  * **Services:** `modules/auth/services/otp.service.js` → `issueOtp()` (line 16), `verifyOtp()` (line 58), `hashOtp()` (line 11); `mail.service.js` → `sendOtpEmail()` (line 3)
  * **Models:** `modules/auth/models/User.js`, `modules/auth/models/Otp.js`
* **Step-by-step flow**
  1. The user submits the form. `AuthPage.run()` sends `POST /api/auth/register` with `{name, email, password}`.
  2. `sensitiveLimiter` (50 requests per 15 minutes per IP) runs, then `validate(registerSchema)`. Zod trims and lowercases the email, and the password must be 8–72 characters with at least one letter and one number.
  3. `register()`: if a **verified** user with that email exists, it returns **409**. Otherwise it hashes the password with `bcrypt.hash(password, 12)` and creates the user (or updates an unverified one with the new name and password).
  4. `issueOtp(email, 'register')`:
     * enforces a **60-second cooldown** (`COOLDOWN_MS`) and **5 sends per hour** (`MAX_SENDS_PER_HOUR`), returning 429 if exceeded;
     * generates the code with `crypto.randomInt(0, 1000000)`, padded to 6 digits;
     * stores only `codeHash = HMAC-SHA256(OTP_SECRET, "email:code")` with `expiresAt = now + 10 min`, upserting by `{email, purpose}`;
     * calls `sendOtpEmail()`. If the email fails, the OTP record is deleted and the server returns **502**.
  5. `audit(req, 'auth.register', userId)` writes an `AuditLog`. The response is 201, and the UI switches to `verify-register` mode.
  6. The user enters the code. The UI sends `POST /api/auth/verify-otp` with `{email, otp, purpose:'register'}`.
  7. `verifyOtp()` finds the record. If it is missing or expired → 400. If `attempts >= 5` → delete it and return 429. It recomputes the HMAC and compares with `crypto.timingSafeEqual`. On a wrong code it increments `attempts`; on success it **deletes the record** (single use).
  8. The controller sets `isEmailVerified = true`, creates a refresh session (`createRefreshToken`), signs an access token (`makeAccessToken`), sets the httpOnly cookie and returns `{accessToken, user}`.
  9. The frontend calls `setAccessToken(data.accessToken)` and `onAuthenticated(user)`. `App.jsx` then renders `<Dashboard>`.
* **Key logic to explain**
  * **Why HMAC rather than plain storage?** A database leak does not reveal live codes, and the secret key prevents simple brute-forcing of the hash.
  * **Why `timingSafeEqual`?** A normal comparison can leak through response timing how many characters matched.
  * The `Otp` model has a **TTL index** on `expiresAt` (`index: { expires: 0 }`), so MongoDB deletes expired codes automatically.

### 3.2 Login, account lockout and logout

* **Paths:** `AuthPage.jsx` (`run()`, login mode) · `auth.routes.js` lines 23, 29 · `auth.controller.js` → `login()` (line 104), `burnPasswordCheck()` (line 24), `logout()` (line 224) · `token.service.js` → `createRefreshToken()` (line 54), `makeAccessToken()` (line 32), `setRefreshCookie()` (line 46) · Models: `User`, `RefreshToken`, `AuditLog`
* **Flow**
  1. `POST /api/auth/login` → rate limiter → `validate(loginSchema)`.
  2. `User.findOne({email}).select('+passwordHash')`. The hash is `select:false` by default, so it is never returned accidentally.
  3. **Unknown email:** `burnPasswordCheck()` still runs a bcrypt comparison against a dummy hash, so the response time does not reveal whether the account exists. The server returns a generic 401 "Invalid email or password".
  4. **Locked account** (`lockUntil > now`) → **423**.
  5. **Google-only account** (no `passwordHash`): returns 401 with `code: 'USE_GOOGLE_SIGNIN'`, telling the user to continue with Google or set a password through Forgot password.
  6. **Wrong password:** `failedLoginCount++`. At 5 failures it sets `lockUntil = now + 15 min` and resets the counter. It writes the audit event `auth.login_failed` and returns 401.
  7. **Unverified email:** re-sends the OTP and returns 403 with `code: 'EMAIL_NOT_VERIFIED'`. The frontend switches to the verify screen.
  8. **Disabled account** (`isActive=false`) → 403.
  9. **Success:** resets the counters, sets `lastLoginAt`, creates the refresh session and access token, sets the cookie, writes the audit event `auth.login` and returns `{accessToken, user}`.
  10. **Logout:** `POST /api/auth/logout` reads the cookie, revokes that `RefreshToken` (`revokedAt = now`), clears the cookie and writes an audit entry. It needs no access token, so it still works after the 15-minute token has expired.

### 3.2a Continue with Google (Google Identity Services)

* **Paths**
  * **Frontend:** `modules/auth/components/GoogleSignInButton.jsx` (loads Google's script and renders the official button; hidden when `VITE_GOOGLE_CLIENT_ID` is empty) · `AuthPage.jsx` → `googleSignIn()` (line 100)
  * **Route:** `auth.routes.js` line 24 (`sensitiveLimiter`, `validate(googleSchema)`)
  * **Controller:** `auth.controller.js` → `googleLogin()` (line 164)
  * **Service:** `modules/auth/services/google.service.js` → `verifyGoogleCredential()`, using `google-auth-library`
  * **Model:** `User` (new `googleId` field; `passwordHash` now optional)
* **Flow**
  1. The user clicks **Continue with Google** and picks an account in Google's popup.
  2. Google returns an **ID token**: a JWT signed by Google containing `sub` (Google account id), `email`, `email_verified` and `name`.
  3. The frontend sends `POST /api/auth/google` with `{credential}`.
  4. `verifyGoogleCredential()` calls `OAuth2Client.verifyIdToken({idToken, audience: GOOGLE_CLIENT_ID})`. This checks Google's signature, the expiry, the issuer and that the token was issued **for this app**. The email must be `email_verified`. The email is taken only from the verified token, never from the request body.
  5. `googleLogin()` decides who the user is:
     * a user with this `googleId` exists → sign in;
     * otherwise a user with this email exists → **link** Google to that account. If that account was never verified, its password is **removed**, because the real email owner never confirmed it (this blocks "account pre-hijacking", where someone registers a victim's email in advance);
     * the email is already linked to a *different* Google account → 409;
     * no user → **create** one with `isEmailVerified: true` and no password (Google has already verified the email, so there is no OTP step).
  6. Disabled accounts get 403. Otherwise it issues **exactly the same session** as a password login (`createRefreshToken` → `makeAccessToken` → httpOnly cookie) and writes the audit event `auth.google_register`, `auth.google_linked` or `auth.google_login`.
* **Key points to explain**
  * Everything after step 6 (refresh rotation, idle timeout, `requireAuth`, roles, the eligibility lock) is unchanged; Google only replaces the password/OTP check. This is **OpenID Connect** on top of OAuth 2.0.
  * A Google-only user can still set a password later with Forgot password; after that both methods work.
  * Configuration: `GOOGLE_CLIENT_ID` (backend) and `VITE_GOOGLE_CLIENT_ID` (frontend) hold the same OAuth Client ID. If it is not set, the button is hidden and the API returns 503.

### 3.3 Token refresh, session restore and idle timeout

* **Paths:** `shared/services/client.js` → `refreshSession()` (line 28), request interceptor (line 43), response interceptor (line 50) · `App.jsx` (session restore at line 25; idle logic at lines 46–79, `IDLE_TIMEOUT_MS` line 8) · `auth.controller.js` → `refresh()` (line 210) · `token.service.js` → `rotateRefreshToken()` (line 69), `verifyActiveSession()` (line 122), `revokeStaleBootTokens()` (line 145) · `shared/middleware/auth.js` → `requireAuth()` (line 5)
* **Flow**
  1. **On page load**, `App.jsx` calls `refreshSession()`. The browser sends the httpOnly cookie to `POST /api/auth/refresh`.
  2. `rotateRefreshToken()` looks up `sha256(cookie)` and rejects the session if any of these apply:
     * **missing** cookie;
     * **unknown** token;
     * **issued before the last server restart** (`bootId !== SERVER_BOOT_ID`), which also revokes the whole family;
     * **already revoked**: inside a 15-second grace window it returns `SESSION_RETRY` (a harmless duplicate request); outside it, this is **reuse detection** and the whole token family is revoked;
     * **expired** (8-hour limit);
     * **idle** more than 30 minutes;
     * **user disabled or unverified**.
  3. It **atomically claims** the old token with `findOneAndUpdate({_id, revokedAt:null}, {revokedAt: now})`, so two parallel refreshes cannot both succeed. It then creates a new token in the same `familyId` with the same `expiresAt`, records `replacedBy`, and returns a new access token.
  4. **On every protected API call**, `requireAuth`:
     * verifies the JWT signature, `issuer: 'cadetx-api'` and `audience: 'cadetx-client'`;
     * loads the user and checks `isActive` and `isEmailVerified`;
     * calls `verifyActiveSession(userId, sid)`, which confirms the session family is still live, belongs to this server boot and is not idle, and updates `lastActivityAt` at most once a minute.
  5. **Client-side refresh:** when an API call returns 401, the Axios response interceptor calls `refreshSession()` **once** (guarded by `config._retried`) and replays the request. Only one refresh request runs at a time because they share `refreshPromise`. If the refresh fails, `onSessionExpired()` sends the user back to the login screen with a message.
  6. **Idle logout (client):** `App.jsx` listens to `mousedown`, `keydown`, `scroll` and `touchstart`. After 30 minutes without activity it calls `/auth/logout`. When the tab becomes visible again, it checks elapsed time and calls `/auth/me`.

### 3.4 Forgot / reset password

* **Paths:** `AuthPage.jsx` (modes `forgot` and `reset`) · `auth.controller.js` → `forgotPassword()` (line 243), `verifyOtpController()` reset branch (line 74), `resetPassword()` (line 266) · `token.service.js` → `revokeAllForUser()` (line 154)
* **Flow**
  1. `POST /forgot-password`. If no **verified** account exists, the server returns 404 `ACCOUNT_NOT_FOUND` and the UI shows a "Create account" button. A disabled account gets 403. Otherwise `issueOtp(email,'reset')` runs.
  2. Optionally `POST /verify-otp` with `purpose:'reset'`, which calls `verifyOtp(..., {consume:false})`. This **checks** the code without using it up.
  3. `POST /reset-password` sends `{email, otp, newPassword}`. `verifyOtp` **consumes** the code, the password is re-hashed with bcrypt (cost 12), the lockout counters are cleared, **`revokeAllForUser()` logs out every device**, and the audit event `auth.password_reset` is written.

### 3.5 Role-based dashboard (UI routing)

* **Paths:** `modules/layout/views/Dashboard.jsx` → `CANDIDATE_MENU` (line 21), `ADMIN_MENU` (line 30), `LOCKED_PAGES` (line 45), `isEligible`/`modulesLocked` (lines 142–143), `go(id, section)` (line 145), `renderPage()` (line 186)
* **How it works**
  * The app uses **no router library**. The `active` state holds the current page id, and `renderPage()` returns the matching component in a `switch`.
  * `isAdmin = user.role === 'admin'` chooses `ADMIN_MENU` or `CANDIDATE_MENU` and which data to load: `loadAdminData()` (users, logs, stats) or `loadCandidateSummary()` plus `eligibilityApi.getLatest()`.
  * `go(id)`: if the candidate is **not eligible** and `id` is in `LOCKED_PAGES`, it redirects to `eligibility` and sets `eligGate` to `'required'` (no check done yet) or `'not-eligible'`, which shows an explanatory alert.
  * `go('initials', 'fitness')` passes a `focus` value so the Initials page opens with the Fitness stage expanded.
  * The sidebar collapsed state is saved in `localStorage` under `cadetx.sidebarCollapsed`.

### 3.6 Eligibility Check (rules engine)

* **Paths**
  * **Frontend:** `modules/eligibility/views/EligibilityPage.jsx` (`handleEvaluate`, line 13), `EligibilityForm.jsx` (`handleSubmit`, line 27; live percentage preview), `EligibilityReport.jsx`, `eligibility.constants.js` (`buildInitialForm`), `eligibility.api.js`
  * **Route:** `modules/eligibility/routes/eligibility.routes.js`
  * **Schema:** `eligibility.schemas.js` → `evaluateEligibilitySchema` (enums, numeric ranges, refine `obtainedMarks ≤ totalMarks`)
  * **Controller:** `eligibility.controller.js` → `evaluateAndSave()` (line 5), `getLatestAssessment()` (line 25), `getAssessmentHistory()` (line 36)
  * **Rules:** `eligibility.rules.js` → `PMA_STANDARDS` (line 5), `getAdvertisementCutoffDate()` (line 16), `calculateAge()` (line 22), `evaluateEligibility()` (line 42)
  * **Model:** `EligibilityAssessment.js`
* **Flow**
  1. The form validates on the client (marks, height 100–250, weight 30–200, rejections 0–10) and converts values to numbers.
  2. `POST /api/eligibility/evaluate` → `requireAuth` → `validate(evaluateEligibilitySchema)`.
  3. `evaluateEligibility(data)` (pure function, no database access):
     * **Age (line 46):** `calculateAge()` computes years and months at the **cutoff date** (`PMA_CUTOFF_DATE`, default `2026-11-01`). The maximum is 22, or 24 for graduates (Bachelor 2-year, BS 4-year, Master/MPhil). The minimum is 17.
     * **Gender (line 56):** must be Male. **Marital status (line 59):** must be Unmarried. **Nationality (line 62):** Pakistani or Dual National.
     * **Education (line 65):** the level must not be Matric, and `obtained/total × 100 ≥ 55`.
     * **Height (line 70):** ≥ 162.5 cm. **BMI (line 73):** `weight / (height_m²)` between 17.5 and 25.5.
     * **ISSB (line 78):** at most 1 earlier rejection. **Academy (line 81):** no previous withdrawal.
     * It builds a `checks[]` array with a `detail` message for each check. `overallStatus = 'Eligible'` only if **every** check passed (`allPassed`, line 164).
  4. The controller stores the raw inputs together with `computed` as a new `EligibilityAssessment` document, writes the audit event `ELIGIBILITY_CHECKED` and returns it.
  5. `Dashboard` stores it in `assessment`, which immediately recalculates `modulesLocked`. `EligibilityReport` then shows the overall result and each check.
* **Why save a new document every time?** It keeps a full history (`GET /history`). The **latest** document, sorted by `createdAt` descending and supported by the index `{user:1, createdAt:-1}`, decides access.

### 3.7 Server-side eligibility lock

* **Path:** `shared/middleware/requireEligible.js` → `requireEligible()` (line 5); applied in `initials/routes/academic.routes.js` and `initials/routes/verbal.routes.js`
* **Logic:** non-candidate roles skip the check. Otherwise it loads the candidate's latest assessment. If there is none → 403 `ELIGIBILITY_REQUIRED`. If the status is not "Eligible" → 403 `NOT_ELIGIBLE`. This means that even someone who bypasses the React lock (for example with Postman) cannot use the practice APIs.

### 3.8 Initials Hub (Stage 01 page)

* **Paths:** `modules/initials/views/InitialsHub.jsx` → `InitialsHub()` (line 135), `McqDetail()` (line 27), `MedicalDetail()` (line 87), `PRACTICE_SECTIONS` map · `initials.data.js` (`INITIAL_STAGES`, `MCQ_TIPS`, `INITIAL_MEDICAL_CHECKS`, `MEDICAL_TIPS`, `INITIAL_INTERVIEW_TOPICS`) · `initials.css` · `initials/views/FitnessGuide.jsx` + `initials/data/fitness.data.js` · Data: `GET /api/initials/summary`
* **How it works:** `openId` state holds which stage is open (`mcq`, `fitness`, `medical` or none). Clicking a card toggles it, and a `useRef` scrolls the panel into view. `McqDetail` reads `summary.questionCounts[section]` and `summary[progressKey]` to show counts, progress bars and a Start button (Verbal → `verbal-practice`, Academic → `academic-practice`). Non-Verbal has no entry in `PRACTICE_SECTIONS`, so its button reads "Practice opens soon".

### 3.9 Practice engine (Academic & Verbal, 15-MCQ sessions)

* **Paths**
  * **Frontend:** `modules/initials/components/SectionPractice.jsx` (phase state machine: `loading → session → result`, or `empty` / `error`), `PracticeSession.jsx` (timer, navigator, `handleFinish()` line 40), `PracticeResultReview.jsx` (score banner, statistics, filters), `initials/views/AcademicPractice.jsx` and `initials/views/VerbalPractice.jsx` (each only passes a config object and its API), `initials/services/academic.api.js`, `initials/services/verbal.api.js`
  * **Routes:** `initials/index.js` (mounts `/summary`, `/academic`, `/verbal`), `initials/routes/academic.routes.js`, `initials/routes/verbal.routes.js`
  * **Controllers:** `initials/controllers/academic.controller.js` (`startAcademicPractice`, `submitAcademicPractice`, `getInitialsSummary`), `initials/controllers/verbal.controller.js` (`startVerbalPractice`, `submitVerbalPractice`)
  * **Service:** `initials/services/practice.service.js` → `SECTION_CONFIG` (line 7), `resolveSectionCategoryIds()` (line 34), `buildSectionQuestionFilter()` (line 43), `getOrderedSectionQuestions()` (line 51), `buildPracticeCounts()` (line 65), **`getNextSectionBatch()`** (line 77), **`gradeAndSaveSectionAttempt()`** (line 132), `computeStreakDays()` (line 269), `computeSectionProgress()` (line 290), `getAllSectionCounts()` (line 305), **`getCandidateSummary()`** (line 321)
  * **Models:** `initials/models/PracticeAttempt.js`, `mcq/models/Question.js`, `mcq/models/Category.js`
* **Flow: starting a session**
  1. `SectionPractice` mounts and calls `api.startPractice()`, i.e. `GET /api/initials/verbal/practice`. Middleware: `requireAuth`, then `requireEligible`.
  2. `getNextSectionBatch(userId, 'verbal')`:
     * `resolveSectionCategoryIds(['verbal'])` collects the parent category id **and all its active child ids**. Academic uses `['academic','general-knowledge']` so older GK questions are included.
     * `getOrderedSectionQuestions()` loads every **published** question whose `category` **or** `subcategory` is in that set, in a **fixed order** (source PDF, page, createdAt, _id).
     * It loads the user's past attempts for the section, and `buildPracticeCounts()` builds a map of question id → times practised.
     * **Scheduling algorithm:** sort by *times practised* ascending, then by original order, and take 15. The user therefore sees every question once before any repeats, in a deterministic order.
     * It returns the questions **without `correctAnswer`**, so the answer key never reaches the browser before submission.
  3. `PracticeSession` runs a 1-second timer and stores answers as a `{questionId: 'A'..'D'}` object. On finish it asks for confirmation if any questions are unanswered, then sends `{answers:[{questionId, selectedOption|null}], durationSeconds}`.
* **Flow: submitting**
  1. `POST /api/initials/verbal/submit` → `requireAuth` → `requireEligible` → `validate(submitAcademicSchema)`: 1–15 answers, 24-character hex ids, options A–D or null, duration 0–86400.
  2. `gradeAndSaveSectionAttempt()`:
     * removes duplicate question ids;
     * re-loads the questions from the database, **restricted to the section filter** (a user cannot submit questions from another section);
     * grades **on the server**: `isCorrect = selected === correctAnswer`;
     * computes `score = round(correct / total × 100)` and `accuracy = round(correct / answered × 100)`;
     * saves a `PracticeAttempt` with per-item results;
     * recalculates coverage (unique questions practised ÷ total available).
  3. The response includes `summary`, `progress` and `results` (now with `correctAnswer` and `explanation`). `PracticeResultReview` displays them, and `onComplete()` refreshes the dashboard summary.
* **Summary / statistics (`GET /api/initials/summary`):** `getCandidateSummary()` reads the latest 100 attempts and returns `testsCompleted`, `averageScore`, `bestScore`, average `accuracy`, `streakDays` (consecutive days ending today or yesterday), `questionCounts` per section, and `academicProgress` / `verbalProgress`.

### 3.9a AI personalised fitness plan (OpenRouter)

* **Paths**
  * **Frontend:** `modules/initials/components/FitnessPlanner.jsx` (container: loading → intro / form → generating → result; `generate()` line 40), `FitnessPlanForm.jsx` (4 groups of inputs), `FitnessPlanResult.jsx` (readiness cards, phase tabs, sessions, checkpoints, tips), `data/fitnessPlan.data.js` (options, `toPayload()`), `services/fitness.api.js`; shown at the top of `views/FitnessGuide.jsx`
  * **Routes:** `initials/routes/fitness.routes.js`: `router.use(requireAuth, requireEligible)`; `POST` adds `generateLimiter` (5 requests / 10 min per IP) and `validate(generatePlanSchema)`
  * **Validator:** `initials/validators/fitness.schemas.js` → `generatePlanSchema`
  * **Controller:** `initials/controllers/fitness.controller.js` → `getFitnessPlan()` (line 17), `createFitnessPlan()` (line 44), `plansToday()` (line 10)
  * **Services:** `initials/services/fitnessReadiness.service.js` → `STANDARDS` (line 6), `computeReadiness()` (line 48) · `initials/services/fitnessPlan.service.js` → `planSchema` (line 10), `SYSTEM_PROMPT` (line 46), `buildUserPrompt()` (line 74), `generateFitnessPlan()` (line 94) · `shared/services/openrouter.js` → `chatJSON()` (line 89), `callModel()` (line 37), `requestModel()` (line 48), `extractJson()` (line 25), `DEFAULT_MODELS` (line 9)
  * **Model:** `initials/models/FitnessPlan.js`
* **Inputs and why each is needed** (based on exercise-prescription practice, FITT: frequency, intensity, time, type; plus PAR-Q-style health screening)
  * **Profile:** age, gender, height, weight → training load and BMI context. Pre-filled from the latest Eligibility Check.
  * **Current results** in the 5 PMA events: 1.6 km run time (or "can't run it non-stop yet"), push-ups and sit-ups in 2 min, max chin-ups, ditch confidence → the **gap** to the standard decides the training focus.
  * **Schedule:** weeks until the test (2–16), training days per week (3–6), minutes per session (30/45/60/90) → plan length and weekly volume (the F and T of FITT).
  * **Background:** current activity level → safe starting volume; equipment (track, pull-up bar, gym, home) → which exercises are possible.
  * **Health & safety:** heart condition / chest pain / dizziness / fainting (yes/no) and injuries (free text, max 300 characters) → safety.
* **Flow**
  1. `GET /api/initials/fitness/plan` returns the latest saved plan, form defaults from the Eligibility Check, whether the AI key is configured, and plans left today.
  2. The user submits the form → `POST /api/initials/fitness/plan` → `requireAuth` → `requireEligible` → `generateLimiter` → `validate(generatePlanSchema)`.
  3. `createFitnessPlan()`: if the health question is "Yes" it returns **422 `MEDICAL_CLEARANCE_REQUIRED`** and **does not call the AI**. If the user already made 5 plans today → 429 `DAILY_LIMIT`.
  4. `computeReadiness()` (**rule-based, no AI**) compares each result with the PMA standard and a safe target (run 8:00 / 7:30, push-ups 15 / 25, sit-ups 20 / 35, chin-ups 3 / 6, ditch by confidence) and labels it `not-ready`, `borderline` or `ready`, weakest first. It also computes BMI.
  5. `generateFitnessPlan()` sends a **system prompt** (coach role, PMA standards, safety rules, exact JSON shape) and a **user prompt** (the inputs and the readiness result) to `chatJSON()`.
  6. `chatJSON()` calls OpenRouter's chat-completions API with `response_format: json_object`, trying the configured free models **in order** (default: two named free models, then `openrouter/free`, OpenRouter's router for any free model). It asks the model **not to "think"** (`reasoning: {enabled:false}`), because free reasoning models otherwise spend the whole token budget thinking and return an empty answer; if a model insists on reasoning it retries with low effort. On a rate limit (429), timeout (60 s), empty or invalid answer it moves to the next model. A 401/403 (bad key) stops immediately with 503.
  7. `extractJson()` takes the JSON even if the model wraps it in Markdown, then `planSchema.parse()` checks the structure: phases → sessions → exercises, checkpoints, nutrition, recovery, safety. Long strings are trimmed and numbers coerced.
  8. The plan is saved as a `FitnessPlan` together with the inputs, readiness and model name, the audit event `FITNESS_PLAN_GENERATED` is written, and the result is shown.
* **Key points to explain**
  * **Hybrid design:** rules decide *where the candidate stands*, which is reliable and explainable; the AI only writes *the plan*. The AI cannot change the readiness verdict.
  * **The API key never reaches the browser:** it is read from `OPENROUTER_API_KEY` in `backend/.env` only.
  * **Never trust model output:** it is parsed and schema-validated, and React renders it as plain text (no HTML), so a bad answer cannot break the page or inject script.
  * **Prompt injection:** the free-text injury note is length-limited, quoted, and the system prompt says notes are data, not instructions.
  * **Cost and limits:** free models are rate-limited by OpenRouter, so there is a per-IP limiter (5 / 10 min) and a per-user daily limit (`FITNESS_PLAN_DAILY_LIMIT`, default 5).
  * Without a key, `GET` reports `configured:false`, the button is disabled with a notice, and `POST` returns 503 `AI_NOT_CONFIGURED`.

### 3.10 Results page

* **Paths:** `modules/candidate/views/CandidateViews.jsx` → `CandidateResults()` (line 208) · data from `candidate.data.js` → `loadCandidateSummary()` (line 85), which falls back to empty values if the API fails.
* **Logic:** it combines Verbal and Academic coverage into "MCQs covered", draws one coverage bar per section that has questions, and lists the session history.

### 3.11 Admin: user management & audit logs

* **Paths:** `modules/admin/views/AdminUsers.jsx`, `AdminLogs.jsx`, `LogList.jsx`, `AdminOverview.jsx`, `admin.api.js` · `Dashboard.jsx` → `changeRole()`, `changeStatus()`, `loadAdminData()` (line 94) · Backend: `modules/admin/routes/admin.routes.js` (line 10: `router.use(requireAuth, requireRole('admin'))`), `admin.schemas.js`, `admin.controller.js` → `listUsers()` (line 6), `updateRole()` (line 18), `updateUserStatus()` (line 47), `listAuditLogs()` (line 76) · Models: `User`, `AuditLog`
* **Flow (disabling a user):** the admin clicks Disable, which sends `PATCH /api/admin/users/:id/status {isActive:false}`. Middleware: `requireAuth` → `requireRole('admin')` → `validateObjectId()` → `validate(updateStatusSchema)`. The controller blocks self-disable, saves the user, **revokes every refresh token** (`revokeAllForUser`) and writes the audit event `admin.account_status_changed`. The next request from that user fails in `requireAuth` because `isActive` is false.
* **Audit logging:** `shared/utils/audit.js` → `audit(req, event, userId, meta)` stores the IP and user agent. It **never throws**: a logging failure must not break the actual operation.

### 3.12 Admin: PDF → MCQ extraction pipeline

* **Paths**
  * **Frontend:** `modules/mcq/views/PDFUpload.jsx` → `handleUpload()` (builds `FormData` with the `pdf` field first, then `title` and `categoryId`)
  * **Route:** `modules/mcq/routes/pdf.routes.js` (`requireAuth, requireRole('admin')`, then `upload.single('pdf')`)
  * **Upload configuration:** `pdf.upload.js` (Multer disk storage, random file name `timestamp-uuid.pdf`, `.pdf` extension and MIME check, size limit `MAX_PDF_SIZE_MB` = 20, 1 file)
  * **Controller:** `pdf.controller.js` → `looksLikePdf()` (line 14), `uploadPDF()` (line 24)
  * **Parser:** `pdf-mcq.service.js` → `readPdfLines()` (line 167), `reconstructPageText()` (line 27), `normalizeLine()` (line 19), `extractMCQs()` (line 192), `parseAnswerKey()` (line 63), `splitInlineOptions()` (line 78), `parseQuestions()` (line 93), `calculateHash()` (line 157)
  * **Validator:** `mcq/validators/mcq.validator.js` → `validateMCQ()` (line 3)
  * **Models:** `PDFDocument`, `MCQImport`, `Category`
* **Flow**
  1. Authentication and role are checked **before** Multer runs, so anonymous uploads never reach the disk.
  2. `uploadPDF()` requires a title and an active category, then checks the **magic bytes**: the first 5 bytes must be `%PDF-`. The extension and MIME type alone are not trusted.
  3. **Duplicate detection:** `calculateHash()` streams the file through SHA-256. If a `PDFDocument` with that `fileHash` already exists, the server returns 409. A previous **failed** upload of the same file is cleared so it can be retried.
  4. **Text extraction:** `readPdfLines()` opens the file with pdf.js (`isEvalSupported:false` for safety) and, for each page, calls `getTextContent()`. `reconstructPageText()` rebuilds lines by **grouping text pieces whose y-coordinates differ by ≤ 3 points**, ordering them by x, and inserting spaces where gaps exceed 15% of the font height. Page-number lines are removed with the `PAGE_NOISE` regex.
  5. `extractMCQs()` splits the lines at the **"Answer Key" / "Answers" / "Correct Answers"** heading:
     * `parseAnswerKey()` reads pairs such as `1-B`, `2.C` or `3) (D)` into a `Map`, stopping at an "Explanations" heading;
     * `parseQuestions()` runs a small state machine:
       * `QUESTION_PATTERN` (`1.`, `1)`, `Q1.`, `Question 1)`) starts a new question;
       * `OPTION_PATTERN` (`A.`, `(B)`, `C:`) adds an option, and a repeated letter is flagged as a duplicate;
       * any other line is **appended** to the last option, or to the question text if no option has started (handles wrapped lines);
       * `splitInlineOptions()` splits `A. x B. y C. z D. w` written on one line into 4 options.
  6. `saveCurrent()` attaches the answer from the key, the source page and the original question number, then runs `validateMCQ()`. It checks for: question text present; exactly 4 unique options A–D; no empty option; a correct answer that points to an existing option; a source page present. Duplicate option text is a **warning**, not an error.
  7. If nothing was detected → 422 with guidance (scanned PDFs have no text layer). Otherwise it creates a `PDFDocument` (`status:'processing'`) and `insertMany` of `MCQImport` records (`status: pending` if valid, `needs_correction` if not), then sets the document to `review`.
  8. On any unexpected error the document is marked `failed`, `processingError` is saved, and the uploaded file is deleted.

### 3.13 Admin: MCQ review, approval and publishing

* **Paths:** `modules/mcq/views/MCQReview.jsx` → `toDraft()` (line 9), `dirty` (a `useMemo` JSON comparison, line 45), `loadQueue()` (line 55), `select()`, `save()` (line 97), `handleApprove()` (line 136), `handleReject()` (line 153), `handleApproveAll()` (line 166) · Backend: `mcq/routes/review.routes.js`, `review.schemas.js`, `review.controller.js` → `parsePaging()` (line 12), `refreshDocumentStatus()` (line 19), `assertSubcategory()` (line 27), **`approveSingleRecord()`** (line 34), `getPendingMCQs()` (line 97), `getStats()` (line 120), `updateMCQ()` (line 134), `approveMCQ()` (line 172), `approveAllMCQs()` (line 189), `rejectMCQ()` (line 254) · Models: `MCQImport`, `ReviewLog`, `Question`, `PDFDocument`
* **Flow (approve one)**
  1. The admin selects a question, and `toDraft()` makes an editable copy with exactly 4 option slots. When the draft differs from the original, `dirty` becomes true.
  2. Approve asks for confirmation. **If there are unsaved edits, it first sends `PUT /api/admin/mcqs/:id`**, because the server publishes what is **stored**, not what is on screen.
  3. `updateMCQ()` copies only the allowed fields, checks that the subcategory belongs to the category, re-runs `validateMCQ`, sets the status to `pending` or `needs_correction`, and logs an `edited` ReviewLog with **old and new data**.
  4. `POST /:id/approve` → `approveSingleRecord()`:
     * re-validates (400 if invalid) and checks the category is active and the subcategory is valid;
     * **optimistic concurrency:** `findOneAndUpdate({_id, status: previousStatus}, {status:'approved'})`. If another admin changed it first, nothing matches and the server returns **409**;
     * creates the `Question` (`status:'published'`, `importRecord` link, `approvedBy`). **If that fails, the import is rolled back** to its previous status (a manual compensating action);
     * saves `publishedQuestion` on the import, writes a ReviewLog `approved`, and increments `PDFDocument.approvedCount`.
  5. `refreshDocumentStatus()` sets the PDF to `completed` once no pending or needs-correction imports remain.
* **Bulk approval:** `approveAllMCQs()` loops through pending items (optionally for one document). It skips invalid ones (counted as `skippedInvalidCount`) and ones already taken by another admin (`skippedConflictCount`), and writes the audit event `MCQ_BULK_APPROVED`.
* **Reject:** `rejectSchema` requires a reason (1–1000 characters). An atomic `findOneAndUpdate` marks the item `rejected`, a ReviewLog `rejected` is written, and `rejectedCount` is incremented.

### 3.14 Admin: Question Bank and Study Material

* **Question Bank paths:** `modules/mcq/views/QuestionBank.jsx` (`useEffect` fetch with a `cancelled` flag to ignore stale responses; `handleSearch`, `handleDelete`) · `mcq/routes/question.routes.js` · `question.controller.js` → `getQuestions()` (line 9), `deleteQuestion()` (line 46)
  * `getQuestions()` filters `status:'published'` plus optional category, subcategory and difficulty, and searches with `$regex` built through **`escapeRegex()`**, so user input cannot form an expensive or malicious pattern (a ReDoS risk). Pagination is capped at 100 per page.
  * `deleteQuestion()` deletes the question, sets `MCQImport.publishedQuestion = null`, **recounts** the PDF's `approvedCount` from the database and writes the audit event `QUESTION_DELETED`.
* **Study Material paths:** `modules/mcq/views/StudyMaterial.jsx` (`load`, `handleDelete`) · `pdf.controller.js` → `getPDFDocuments()` (line 134; `select('-filePath')` hides the server path), `deletePDFDocument()` (line 148)
  * **Cascade delete:** published Questions with `source.document = id`, the `MCQImport` records and their `ReviewLog` entries are deleted in parallel (`Promise.all`), then the document and the file on disk, followed by the audit event `PDF_DELETED`.

### 3.15 Categories

* **Paths:** `mcq/models/Category.js`, `category.routes.js`, `category.controller.js` → `getCategories()` (line 4), `createCategory()` (line 22); `category.seed.js` → `DEFAULT_CATEGORIES`, `seedCategories()` (line 46); `scripts/seed-categories.js`; `server.js` line 29
* **Logic:** there are two levels (`parent` is null for a top-level category). `getCategories()` returns parents, each with a `children[]` array. `seedCategories()` is **idempotent**: it uses `updateOne(..., {$setOnInsert}, {upsert:true})`, so running it repeatedly creates only the missing items. It also moves an old top-level "General Knowledge" category under Academic.

### 3.16 Central error handling and validation helpers

* `shared/middleware/validate.js` → `validate(schema)`: runs Zod `safeParse` on `req.body`. On failure it returns 400 with `errors[{field, message}]`. On success it **replaces `req.body` with the cleaned data** (trimmed, lowercased, defaults applied).
* `shared/middleware/objectId.js` → `validateObjectId()`: rejects invalid `:id` values with 400 instead of a Mongoose CastError.
* `shared/middleware/errorHandler.js` → `notFound()` and `errorHandler()`:
  * converts Multer errors to 413/400, bad JSON to 400, Mongoose `ValidationError`/`CastError` to 400, and duplicate keys (`11000`) to 409;
  * hides internal details on 500 responses;
  * passes string `code` values through (for example `SESSION_EXPIRED`) so the client can react.
* `shared/utils/httpError.js` → `class HttpError` lets services `throw new HttpError(429, '...')`.

---

## 4. API Routes & Authentication/Authorization Reference

**Access levels:**
* **Public:** no login required.
* **User:** any logged-in, verified, active account.
* **Eligible Candidate:** a logged-in candidate whose latest eligibility result is "Eligible"; admin and reviewer roles pass automatically.
* **Admin:** `role === 'admin'`.

### 4.1 Endpoint table

| Method | Endpoint | Access | Middleware | Controller | Purpose |
|---|---|---|---|---|---|
| GET | `/api/health` | Public | — | inline in `app.js` | Health check |
| POST | `/api/auth/register` | Public | `sensitiveLimiter`, `validate(registerSchema)` | `register` | Create or refresh an unverified account, send OTP |
| POST | `/api/auth/verify-otp` | Public | `sensitiveLimiter`, `validate(verifyOtpSchema)` | `verifyOtpController` | Verify email (logs in) or pre-check a reset code |
| POST | `/api/auth/resend-otp` | Public | `sensitiveLimiter`, `validate(resendOtpSchema)` | `resendOtp` | Resend a register or reset OTP |
| POST | `/api/auth/login` | Public | `sensitiveLimiter`, `validate(loginSchema)` | `login` | Log in, issue tokens |
| POST | `/api/auth/google` | Public | `sensitiveLimiter`, `validate(googleSchema)` | `googleLogin` | Verify a Google ID token, then sign in, link or create the account |
| POST | `/api/auth/forgot-password` | Public | `sensitiveLimiter`, `validate(forgotSchema)` | `forgotPassword` | Send reset OTP |
| POST | `/api/auth/reset-password` | Public | `sensitiveLimiter`, `validate(resetPasswordSchema)` | `resetPassword` | Set new password, revoke all sessions |
| POST | `/api/auth/refresh` | Public (needs refresh cookie) | — | `refresh` | Rotate refresh token, new access token |
| POST | `/api/auth/logout` | Public (uses refresh cookie) | — | `logout` | Revoke session, clear cookie |
| GET | `/api/auth/me` | User | `requireAuth` | `me` | Current user profile |
| GET | `/api/admin/users` | Admin | `requireAuth`, `requireRole('admin')` | `listUsers` | List users |
| PATCH | `/api/admin/users/:id/role` | Admin | + `validateObjectId`, `validate(updateRoleSchema)` | `updateRole` | Change role |
| PATCH | `/api/admin/users/:id/status` | Admin | + `validateObjectId`, `validate(updateStatusSchema)` | `updateUserStatus` | Enable or disable an account |
| GET | `/api/admin/audit-logs` | Admin | `requireAuth`, `requireRole('admin')` | `listAuditLogs` | Last 100 audit events |
| GET | `/api/categories` | User | `requireAuth` | `getCategories` | Category tree |
| POST | `/api/categories` | Admin | `requireAuth`, `requireRole('admin')` | `createCategory` | Create a category (no UI yet) |
| POST | `/api/admin/pdf/upload` | Admin | `requireAuth`, `requireRole('admin')`, `upload.single('pdf')` | `uploadPDF` | Upload a PDF and extract MCQs |
| GET | `/api/admin/pdf/documents` | Admin | `requireAuth`, `requireRole('admin')` | `getPDFDocuments` | List study material |
| DELETE | `/api/admin/pdf/documents/:id` | Admin | + `validateObjectId` | `deletePDFDocument` | Cascade delete a PDF |
| GET | `/api/admin/mcqs/pending` | Admin | `requireAuth`, `requireRole('admin')` | `getPendingMCQs` | Paginated review queue (`?page&limit&documentId`) |
| GET | `/api/admin/mcqs/stats` | Admin | same | `getStats` | Pipeline counts |
| POST | `/api/admin/mcqs/approve-all` | Admin | + `validate(approveAllSchema)` | `approveAllMCQs` | Bulk approve valid MCQs |
| PUT | `/api/admin/mcqs/:id` | Admin | + `validateObjectId`, `validate(updateMcqSchema)` | `updateMCQ` | Edit an MCQ in review |
| POST | `/api/admin/mcqs/:id/approve` | Admin | + `validateObjectId` | `approveMCQ` | Approve and publish |
| POST | `/api/admin/mcqs/:id/reject` | Admin | + `validateObjectId`, `validate(rejectSchema)` | `rejectMCQ` | Reject with reason |
| GET | `/api/admin/questions` | Admin | `requireAuth`, `requireRole('admin')` | `getQuestions` | Search and filter published bank |
| DELETE | `/api/admin/questions/:id` | Admin | + `validateObjectId` | `deleteQuestion` | Delete a published question |
| GET | `/api/initials/summary` | User | `requireAuth` | `getInitialsSummary` | Statistics, counts, progress, history |
| GET | `/api/initials/academic/practice` | Eligible Candidate | `requireAuth`, `requireEligible` | `startAcademicPractice` | Next 15 Academic MCQs |
| POST | `/api/initials/academic/submit` | Eligible Candidate | `requireAuth`, `requireEligible`, `validate(submitAcademicSchema)` | `submitAcademicPractice` | Grade and save an Academic attempt |
| GET | `/api/initials/verbal/practice` | Eligible Candidate | `requireAuth`, `requireEligible` | `startVerbalPractice` | Next 15 Verbal MCQs |
| POST | `/api/initials/verbal/submit` | Eligible Candidate | `requireAuth`, `requireEligible`, `validate(submitAcademicSchema)` | `submitVerbalPractice` | Grade and save a Verbal attempt |
| GET | `/api/initials/fitness/plan` | Eligible Candidate | `requireAuth`, `requireEligible` | `getFitnessPlan` | Latest AI plan, form defaults, plans left today |
| POST | `/api/initials/fitness/plan` | Eligible Candidate | `requireAuth`, `requireEligible`, `generateLimiter`, `validate(generatePlanSchema)` | `createFitnessPlan` | Readiness rules + AI plan (OpenRouter), saved |
| GET | `/api/eligibility/latest` | User | `requireAuth` | `getLatestAssessment` | Latest assessment or null |
| GET | `/api/eligibility/history` | User | `requireAuth` | `getAssessmentHistory` | Last 10 assessments (no UI yet) |
| POST | `/api/eligibility/evaluate` | User | `requireAuth`, `validate(evaluateEligibilitySchema)` | `evaluateAndSave` | Run the rules and save the result |

Global middleware (for every route, in `app.js`): `helmet()`, `cors({origin: CLIENT_ORIGIN list, credentials:true})`, `express.json({limit:'100kb'})`, `cookieParser()`, `pino-http` (Authorization and Cookie headers redacted), and finally `notFound` and `errorHandler`.

### 4.2 Authentication & security flow in detail

**Signup and email OTP**
1. The password is checked by Zod and hashed with **bcrypt, cost factor 12**. The plain password is never stored or logged.
2. The OTP is 6 digits from `crypto.randomInt` (cryptographically secure) and is stored only as an **HMAC-SHA256** with `OTP_SECRET`.
3. **Limits:**
   * the code expires after 10 minutes, and a TTL index auto-deletes it;
   * 5 wrong attempts delete the code;
   * one send per 60 seconds and at most 5 per hour;
   * the route is limited to 50 requests per 15 minutes per IP.
4. Successful verification consumes the code and logs the user in.

**Token generation and storage**
* **Access token:** `jwt.sign({sub, role, email, sid}, JWT_ACCESS_SECRET, {expiresIn:'15m', issuer:'cadetx-api', audience:'cadetx-client'})`.
  * `sid` is the session's `familyId`, which ties the JWT to a server-side session so it can be revoked early.
  * The browser keeps it in a **JavaScript variable only** (not `localStorage`), which limits theft through XSS.
* **Refresh token:** `crypto.randomBytes(48)` (96 hex characters).
  * It is sent as an **httpOnly, SameSite=Lax cookie** (Secure when `COOKIE_SECURE=true`) restricted to path `/api/auth`, so it is only sent to auth endpoints.
  * It has no `maxAge`, so it is a session cookie that disappears when the browser closes.
  * The database stores only `sha256(token)` along with `userId`, `familyId`, `bootId`, `lastActivityAt`, `expiresAt` (TTL), `revokedAt`, `replacedBy`, `userAgent` and `ip`.
* **Rotation and reuse detection:** every refresh revokes the old token and issues a new one in the same family. Presenting an already-revoked token (outside the 15-second grace window) revokes the **entire family**, so a stolen token stops working for everyone.

**Validation in the auth middleware (`requireAuth`)**
1. It reads `Authorization: Bearer <token>` and runs `jwt.verify` (signature, expiry, issuer, audience).
2. It loads the user from the database, so role changes and disabling take effect on the **next request**, without waiting for the token to expire.
3. It calls `verifyActiveSession(userId, sid)`: the session must not be revoked, must belong to the current server boot, must not have expired and must not be idle for more than 30 minutes. It also updates `lastActivityAt` (at most once a minute).
4. Every failure returns 401 with `code:'SESSION_EXPIRED'`, which the client recognises.

**Role-Based Access Control (RBAC)**
* **Roles:** `candidate` (default), `admin`, `reviewer` (enum in `User.js`).
* **Backend (the real security):** `requireRole(...roles)` returns 403 unless `req.user.role` is in the allowed list. Admin routers apply it to **every** route with `router.use(requireAuth, requireRole('admin'))` (admin, pdf, review and question routers). `requireEligible` adds a business-rule gate for candidates.
* **Frontend (user experience only):** `Dashboard.jsx` chooses `ADMIN_MENU` or `CANDIDATE_MENU` by role. Hiding menu items is **not** security; the backend checks are.
* **Becoming an admin:** there is no self-service path. It happens only through `scripts/make-admin.js` (a server-side CLI) or by an existing admin through `PATCH /role`.

---

## 5. Database Schema & Models Breakdown

All models use `{ timestamps: true }`, which adds `createdAt` and `updatedAt`.

### 5.1 `User` — `modules/auth/models/User.js`

| Field | Type | Notes |
|---|---|---|
| name | String | required, trimmed, max 80 |
| email | String | required, **unique**, lowercase, trimmed, indexed |
| passwordHash | String | **`select:false`** (never returned unless explicitly requested); `null` for Google-only accounts |
| googleId | String | Google account id (`sub`); **unique, sparse** (only Google-linked users have one) |
| role | String enum | `candidate` (default) / `admin` / `reviewer` |
| isEmailVerified | Boolean | default false; login is blocked until true |
| isActive | Boolean | default true; an admin can disable |
| failedLoginCount | Number | lockout counter |
| lockUntil | Date | null or lock expiry |
| lastLoginAt | Date | |

*Design:* the lockout fields live on the user so the check needs no extra query. `select:false` protects the hash from accidental exposure.

### 5.2 `Otp` — `modules/auth/models/Otp.js`

| Field | Type | Notes |
|---|---|---|
| email | String | lowercase, indexed |
| purpose | String enum | `register` / `reset` |
| codeHash | String | HMAC of the code |
| attempts | Number | wrong tries |
| sendCount | Number | sends within the current hour |
| lastSentAt | Date | for the cooldown |
| expiresAt | Date | **TTL index `expires: 0`**: MongoDB deletes the document at this time |

Index: **unique `{email, purpose}`**, so each email has at most one active code per purpose.

### 5.3 `RefreshToken` — `modules/auth/models/RefreshToken.js`

| Field | Type | Notes |
|---|---|---|
| userId | ObjectId → **User** | indexed |
| tokenHash | String | **unique**, SHA-256 of the cookie value |
| familyId | String | indexed; one per login session, used as `sid` in the JWT |
| bootId | String | indexed; the server run that issued it |
| lastActivityAt | Date | for the idle timeout |
| expiresAt | Date | **TTL index** (8-hour maximum session) |
| revokedAt | Date | null while active |
| replacedBy | String | hash of the next token (rotation chain) |
| userAgent, ip | String | for auditing |

### 5.4 `AuditLog` — `shared/models/AuditLog.js`

| Field | Type | Notes |
|---|---|---|
| userId | ObjectId → **User** | null for anonymous events (e.g. a failed login with an unknown email) |
| event | String | e.g. `auth.login`, `admin.role_changed`, `PDF_DELETED`, `MCQ_BULK_APPROVED`, `ELIGIBILITY_CHECKED` |
| ip, userAgent | String | |
| meta | Mixed | free-form details (target user, counts…) |

### 5.5 `Category` — `modules/mcq/models/Category.js`

| Field | Type | Notes |
|---|---|---|
| name | String | required |
| slug | String | required, lowercase (`verbal`, `non-verbal`, `academic`, `analogy`, …) |
| parent | ObjectId → **Category** (self-reference) | null for a top-level category |
| description | String | |
| isActive | Boolean | inactive categories are hidden and block approval |
| sortOrder | Number | display order |

Index: **unique `{slug, parent}`**. The same slug may exist under different parents, but not twice under the same parent. *Design:* a self-referencing tree gives a flexible two-level taxonomy (3 sections → 21 subcategories by default).

### 5.6 `PDFDocument` — `modules/mcq/models/PDFDocument.js`

| Field | Type | Notes |
|---|---|---|
| title, originalName | String | required |
| filePath | String | required, **`select:false`** (the server path is not exposed) |
| fileHash | String | **unique**, SHA-256 of the file (duplicate detection) |
| fileSize | Number | |
| category | ObjectId → **Category** | required |
| uploadedBy | ObjectId → **User** | required |
| status | enum | `uploaded` / `processing` / `review` / `completed` / `failed` |
| totalPages, extractedCount, approvedCount, rejectedCount | Number | pipeline counters |
| processingError | String | failure reason |

### 5.7 `MCQImport` — `modules/mcq/models/MCQImport.js` (the staging area)

| Field | Type | Notes |
|---|---|---|
| document | ObjectId → **PDFDocument** | required |
| questionText | String | required |
| options | `[{key: A–D, text}]` | sub-documents without `_id`; text may be empty while editing |
| correctAnswer | enum A–D or null | null if missing from the answer key |
| explanation | String | |
| category / subcategory | ObjectId → **Category** | |
| difficulty | enum | easy / medium / hard / unclassified |
| questionType | enum | text / image / mixed |
| source | `{pageNumber, originalQuestionNumber}` | traceability to the PDF |
| validation | `{isValid, errors[], warnings[]}` | output of `validateMCQ` |
| status | enum | `pending` / `approved` / `rejected` / `needs_correction` |
| reviewedBy → User, reviewedAt, rejectionReason | | |
| publishedQuestion | ObjectId → **Question** | link once published |

Indexes: `{document, source.pageNumber}` (questions of one PDF in page order) and `{status, createdAt:-1}` (the review queue query).
*Design:* extracted data is **never published directly**. Keeping a separate staging collection means unverified or broken parser output can never reach candidates.

### 5.8 `ReviewLog` — `modules/mcq/models/ReviewLog.js`

| Field | Type | Notes |
|---|---|---|
| importRecord | ObjectId → **MCQImport** | required |
| admin | ObjectId → **User** | required |
| action | enum | edited / approved / rejected / needs_correction |
| oldData, newData | Mixed | before/after snapshot (for edits) |
| reason | String | rejection reason |

*Design:* a full accountability trail of who changed what, separate from the general AuditLog.

### 5.9 `Question` — `modules/mcq/models/Question.js` (the published bank)

| Field | Type | Notes |
|---|---|---|
| questionText | String | required, trimmed |
| options | `[{key, text}]` | **custom validator: exactly 4 options with unique keys A–D** |
| correctAnswer | enum A–D | required |
| explanation | String | |
| category | ObjectId → **Category** | required |
| subcategory | ObjectId → **Category** | optional |
| difficulty, questionType | enums | as in MCQImport |
| source | `{document → PDFDocument, pageNumber, originalQuestionNumber}` | |
| importRecord | ObjectId → **MCQImport** | required, **unique** (one import publishes at most one question) |
| status | enum | published / archived |
| createdBy, approvedBy | ObjectId → **User** | `approvedBy` required |

Index: compound `{category, subcategory, difficulty, status}` for filtering by section.
*Design:* the schema-level validator enforces question quality a second time, in addition to `validateMCQ`.

### 5.10 `PracticeAttempt` — `modules/initials/models/PracticeAttempt.js`

| Field | Type | Notes |
|---|---|---|
| user | ObjectId → **User** | required, indexed |
| section | String | `academic` / `verbal`, indexed |
| sectionLabel | String | display name |
| totalQuestions, answeredCount, correctCount | Number | with min constraints |
| score, accuracy | Number | 0–100 |
| durationSeconds | Number | |
| items | `[{question → Question, selectedOption, correctAnswer, isCorrect}]` | per-question results (no `_id`) |

Indexes: `{user, createdAt:-1}` (history and summary) and `{user, section, createdAt:-1}` (per-section scheduling).
*Design:* the correct answer is **copied into each item**, so old results stay accurate even if a question is later edited or deleted.

### 5.11 `EligibilityAssessment` — `modules/eligibility/models/EligibilityAssessment.js`

| Field | Type | Notes |
|---|---|---|
| user | ObjectId → **User** | indexed |
| dateOfBirth | Date | |
| gender, maritalStatus, nationality, domicile, educationLevel | String | |
| obtainedMarks, totalMarks, heightCm, weightKg | Number | |
| issbRejectionCount | Number | min 0 |
| previousAcademyWithdrawal | Boolean | |
| computed | sub-object | `cutoffDate, ageYears, ageMonths, ageLabel, educationPercentage, bmi, overallStatus ('Eligible' / 'Not Eligible'), summaryText, checks[{key, label, status, detail}]` |

Index: `{user, createdAt:-1}` (fast "latest assessment" lookup, used by `requireEligible` on every practice request).
*Design:* inputs and outputs are stored together, so a result can always be explained later, even if the rules change.

### 5.11a `FitnessPlan` — `modules/initials/models/FitnessPlan.js`

| Field | Type | Notes |
|---|---|---|
| user | ObjectId → **User** | required, indexed |
| inputs | Mixed | the validated form answers |
| readiness | Mixed | rule-based result: `events[{key, label, current, standard, target, status, note}]`, `bmi`, `priorities` |
| plan | Mixed | the validated AI plan: `title, overview, phases[{name, weeks, goal, sessions[{day, focus, durationMinutes, exercises[]}]}], checkpoints, nutrition, recovery, safety` |
| aiModel | String | which OpenRouter model answered |

Index: `{user, createdAt:-1}` (latest plan, plans today).
*Design:* inputs, readiness and the AI output are stored together, so every plan can be explained later: what the candidate entered, why the plan focuses where it does, and which model wrote it.

### 5.12 Relationship map

```
User ─┬─< RefreshToken (userId)
      ├─< AuditLog (userId)
      ├─< EligibilityAssessment (user)
      ├─< FitnessPlan (user)
      ├─< PracticeAttempt (user) >── items.question ──> Question
      ├─< PDFDocument (uploadedBy)
      └─< ReviewLog (admin)

Category ─< Category (parent)        [self-reference: section → subcategory]
Category ─< PDFDocument, MCQImport, Question (category / subcategory)

PDFDocument ─< MCQImport (document) ─1:1─> Question (importRecord ⇄ publishedQuestion)
MCQImport ─< ReviewLog (importRecord)
Otp: standalone, keyed by {email, purpose}
```

---

## 6. Top 20 Expected Viva Questions & Code-Backed Answers

**Q1. Your title says "AI-powered". Where is the AI?**
Be precise. There is **one working AI feature**: the **personalised fitness plan** (section 3.9a). A large language model, reached through the OpenRouter API, writes a week-by-week plan from the candidate's inputs. It is a **hybrid**: a rule engine first rates each PMA event against the standard, and the AI only writes the plan around those weak points. The AI output is schema-validated before it is saved.
The other "AI" items on the landing page (assistant, AI evaluation) are planned. The rest of the system is intelligent but **rule-based**:
* the PDF-to-MCQ parser (`pdf-mcq.service.js`);
* the PMA eligibility rules engine (`eligibility.rules.js`);
* the adaptive practice scheduler (`getNextSectionBatch` in `practice.service.js`).
*(Never claim AI evaluation of tests, interviews or fitness exists.)*

**Q2. Why MongoDB and not a relational database?**
The data is mostly document-shaped:
* an MCQ carries its options array, validation result and source information;
* an attempt carries its items array;
* an assessment carries its `computed.checks` array.
Embedding these avoids joins on the hot paths. The schema also changed a lot during development (for example the `validation` sub-object), which Mongoose handles easily. Integrity comes from Mongoose validators, unique and compound indexes, and `ref` links.

**Q3. How do you store passwords?**
`bcrypt.hash(password, 12)` in `auth.controller.js`. The `passwordHash` field is `select:false`, so it is only loaded with `.select('+passwordHash')` during login. The password policy is enforced by Zod: 8–72 characters (72 is bcrypt's limit), at least one letter and one number.

**Q4. Explain your OTP security.**
`otp.service.js`:
* 6 digits from `crypto.randomInt`, stored only as HMAC-SHA256 with a server secret;
* 10-minute expiry with a TTL index;
* 5 attempts, a 60-second resend cooldown and 5 sends per hour;
* compared with `timingSafeEqual`;
* single-use (deleted on success).
The reset flow checks the code once without consuming it, then consumes it when the new password is submitted.

**Q5. Why two tokens? Why not just one long-lived JWT?**
A JWT cannot be revoked before it expires. We keep the JWT **short (15 minutes) and in memory**, and keep a **revocable, rotating refresh token** in an httpOnly cookie, with only its hash stored in the database. Logout, password reset, disabling an account and server restart can then end a session immediately, and `requireAuth` also checks the session (`verifyActiveSession`) through the `sid` claim.

**Q6. Where is the access token stored on the client, and why?**
In a module variable in `shared/services/client.js` (`let accessToken`), not in `localStorage`, so injected scripts cannot easily read it. After a page reload it is recovered through `POST /auth/refresh` using the httpOnly cookie, which JavaScript cannot read at all.

**Q7. What happens if a refresh token is stolen and reused?**
`rotateRefreshToken()` sees that the token is already revoked. Outside a 15-second grace window (allowed for duplicate requests from two tabs or React StrictMode), it **revokes the whole token family**, logging out both the attacker and the victim. The atomic `findOneAndUpdate({revokedAt:null})` also prevents two parallel refreshes from both succeeding.

**Q8. How does RBAC work, and can a candidate call admin APIs from Postman?**
No. Every admin router starts with `router.use(requireAuth, requireRole('admin'))`. The role is read **from the database on every request** inside `requireAuth`, not trusted from the token, so a demoted admin loses access on the next call. Hiding menus in `Dashboard.jsx` is only for user experience.

**Q9. How is the eligibility lock enforced?**
In two layers:
* **Client:** `Dashboard.go()` redirects locked pages (`LOCKED_PAGES`) to the Eligibility Check.
* **Server:** `requireEligible` on the practice routes reads the latest `EligibilityAssessment` and returns 403 `ELIGIBILITY_REQUIRED` or `NOT_ELIGIBLE`.

**Q10. Walk me through `evaluateEligibility()`.**
`eligibility.rules.js` line 42. It is a pure function:
* computes the age at the advertisement cutoff date (`calculateAge`), allowing up to 22, or 24 for graduates;
* checks gender, marital status and nationality;
* requires at least Intermediate and education ≥ 55%;
* requires height ≥ 162.5 cm and BMI 17.5–25.5;
* allows at most 1 ISSB rejection and no academy withdrawal.
Each check produces Passed/Failed with a reason, and the result is Eligible only if all 9 pass. The thresholds live in one `PMA_STANDARDS` object, and the cutoff date comes from `PMA_CUTOFF_DATE`, so a new course advertisement needs no code change.

**Q11. How does the PDF parser detect questions and answers?**
`pdf-mcq.service.js`:
1. pdf.js returns positioned text pieces. `reconstructPageText()` groups them into lines by y-coordinate (≤ 3-point tolerance) and orders them by x.
2. Page-number noise is removed.
3. The lines are split at the "Answer Key" heading. `parseAnswerKey()` reads pairs such as `1-B`.
4. `parseQuestions()` is a line-by-line state machine: a numbered line starts a question, an `A.`/`(B)` line adds an option, and any other line continues the previous text. `splitInlineOptions()` handles all four options on one line.
5. Every MCQ is validated with `validateMCQ()`.

**Q12. What if the PDF is scanned or the parser makes mistakes?**
A scanned PDF has no text layer, so nothing is extracted and the API returns 422 with guidance. For partial errors, nothing goes live automatically: items failing `validateMCQ` are marked `needs_correction`, and **every** MCQ must be approved by an admin in the Review Center. Bulk approval skips invalid items.

**Q13. How do you stop the same PDF being uploaded twice, and malicious uploads?**
* **Duplicates:** a SHA-256 of the file content (`calculateHash`) is checked against the unique `fileHash` index → 409.
* **Malicious uploads:**
  * authentication and the admin role are checked before Multer runs;
  * Multer checks the extension and MIME type, enforces the size limit and allows one file;
  * files get random names, so the user's file name is never used as a path;
  * the controller verifies the `%PDF-` magic bytes;
  * pdf.js runs with `isEvalSupported:false`;
  * the file path is hidden with `select:false`.

**Q14. Two admins approve the same MCQ at once. What happens?**
`approveSingleRecord()` uses **optimistic concurrency**: `findOneAndUpdate({_id, status: previousStatus}, {status:'approved'})`. Only the first request matches and the second gets 409. If creating the `Question` fails, the import status is rolled back manually. The unique `importRecord` index on `Question` also makes a duplicate publish impossible.

**Q15. Explain the practice question selection algorithm.**
`getNextSectionBatch()`:
* loads all published questions in the section's category tree in a fixed order;
* counts how many times the user has practised each one (`buildPracticeCounts`);
* sorts by count ascending, then by the original order, and takes 15.
The result is **no repeats until the whole bank is covered**, after which the least-practised questions come back first. It is deterministic and fair.

**Q16. How do you prevent cheating in practice tests?**
* The batch response **does not include `correctAnswer`**.
* Grading happens **on the server** in `gradeAndSaveSectionAttempt()`, which re-loads the questions and only accepts ids from the correct section.
* Zod limits submissions to 1–15 valid ids, and duplicates are ignored.
* Scores are calculated on the server, never taken from the client.

**Q17. How are score and accuracy different?**
`score = correct / totalQuestions × 100`, where unanswered questions count against you. `accuracy = correct / answered × 100`, which measures precision on attempted questions only. Both are calculated in `practice.service.js` and stored in `PracticeAttempt`.

**Q18. How is user input validated, and how do you prevent NoSQL injection and ReDoS?**
* JSON write routes use `validate(zodSchema)`, which **replaces `req.body` with the parsed data**, so unexpected fields and operator objects (`{$gt:…}`) are rejected or stripped. The two exceptions check their fields manually in the controller: the multipart PDF upload (`uploadPDF`) and `createCategory`.
* `:id` parameters go through `validateObjectId()`.
* The question search escapes regex characters with `escapeRegex()` before building `$regex`.
* JSON bodies are capped at 100 kB.

**Q19. How do you handle errors consistently?**
* Controllers call `next(error)`. Services throw `HttpError(status, message, code)`.
* The final middleware, `errorHandler`, converts Multer, JSON-parse, Mongoose validation/cast and duplicate-key errors into the right 4xx responses, and hides internals on 500.
* The frontend shows messages through `getErrorMessage()` in `client.js`, and reacts to `code` values such as `SESSION_EXPIRED`, `EMAIL_NOT_VERIFIED` and `ACCOUNT_NOT_FOUND`.

**Q20. What would you improve or add next?**
* AI modules: explanation generation, weak-area analysis from `PracticeAttempt.items`, and interview practice.
* Non-Verbal practice: its category and counts already exist, so it needs only a `SECTION_CONFIG` entry and routes.
* OCR for scanned PDFs.
* MongoDB transactions in `approveSingleRecord` instead of a manual rollback.
* A reviewer-role workflow.
* Automated tests (none exist yet).
* Cloud file storage.
* A UI for category creation and eligibility history (the APIs already exist).

**Bonus Q. Which architecture pattern does your project follow?**
**Modular MVC.** The code is split into feature modules, and each module is layered by MVC role:
* **Model:** Mongoose schemas in `models/`, such as `User`, `Question` and `PracticeAttempt`.
* **Controller:** `controllers/` read the request, call a service or model, and send the response.
* **View:** the React frontend, organised as `views/` and `components/`. The API only returns JSON.

Two extra layers keep the controllers thin:
* `services/` hold the business logic, such as the eligibility rules, the practice engine and the PDF parser;
* `validators/` hold the Zod schemas, which check input before a controller runs.

`routes/` connect each URL to its middleware chain. Example: `POST /api/initials/verbal/submit` → `initials/routes/verbal.routes.js` (`requireAuth` → `requireEligible` → `validate`) → `initials/controllers/verbal.controller.js` → `initials/services/practice.service.js` → `initials/models/PracticeAttempt.js`.

---

## 7. Appendix: Known Gaps (be ready to explain these)

| Area | Fact in the code | Suggested viva answer |
|---|---|---|
| Other AI features | Only the fitness plan uses AI (OpenRouter). Assistant and AI evaluation are landing-page text only | "The fitness plan shows the AI integration pattern (server-side key, prompt, schema validation, fallback). The other AI features are planned for the next phase." |
| Free AI tier | Free OpenRouter models are rate-limited and can change | "Models are configurable (`OPENROUTER_MODELS`) with automatic fallback to `openrouter/free`; per-user and per-IP limits protect the quota." |
| Non-Verbal practice | `SECTION_CONFIG['non-verbal']` exists and questions are counted, but there are no routes, and the UI says "Practice opens soon" | "The engine is generic; adding it means one route file and one config entry, like Verbal." |
| Reviewer role | In the `User.role` enum and assignable, but every admin route requires `admin` | "Reserved for a future reviewer-only workflow; today only admins review." |
| `POST /api/categories`, `GET /api/eligibility/history` | Working endpoints with no frontend | "Backend ready; the UI is pending." |
| Fitness, ISSB & Training, Medical & Interview | Static content (`fitness.data.js`, `initials.data.js`, `CandidateViews.jsx`) | "Mostly informational. Fitness has the AI personalised plan (3.9a); progress tracking and AI evaluation of fitness videos are future work." |
| Approval atomicity | Manual compensating rollback, not a MongoDB transaction (transactions need a replica set) | "Chosen so the app runs on a standalone local MongoDB; the conditional update plus rollback plus unique index cover the race." |
| Tests | No automated test suite in the repo | "Tested manually through the UI and API; adding Jest/Supertest is the next step." |
| Unused code | `CandidateViews.jsx` exports a `CandidateOverview` that `Dashboard.jsx` does not use (it imports the default export of `candidate/views/CandidateOverview.jsx` through `modules/candidate/index.js`) | Leftover from an earlier design. |
| Query validation | `getPendingMCQs` (`review.controller.js` line 101) puts `req.query.documentId` into the filter without Zod/ObjectId validation (body inputs and `:id` params are validated) | "Admin-only route, so the risk is low; the fix is to check it with `mongoose.isValidObjectId()` as `getQuestions` already does." |
| Client-only lock | The Fitness and ISSB pages are locked only in the UI | "They contain no protected data or API; the API with data (practice) is locked on the server." |

---

*End of guide. Every file path, function name and line number above was checked against the repository after the modular-MVC restructure.*
