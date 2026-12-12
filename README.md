# CadetX Phase 1

Registration with email OTP, login, role-based dashboards, the PDF → MCQ → admin review → question bank pipeline, and modular General Knowledge practice.
Node.js + Express + MongoDB (Mongoose) on the backend, React + Vite on the frontend.

## Folder structure (modular MVC)

The project follows **MVC inside feature modules**. Every feature (auth, admin, eligibility, initials, mcq) is
a self-contained folder, and inside it the files are split by MVC role:

| MVC role | Backend (Express API) | Frontend (React) |
|---|---|---|
| **Model** | `models/` Mongoose schemas (data + rules on the data) | `services/` API calls, `data/` constants and static content |
| **View** | JSON responses; the React app is the presentation layer | `views/` screens, `components/` reusable pieces, `styles/` |
| **Controller** | `controllers/` handle the request and build the response | the screen's state and event handlers inside `views/` |
| Supporting | `routes/` URL → middleware → controller, `services/` business logic, `validators/` Zod schemas, `middleware/` | `index.js` the module's public exports |

Rule of thumb: **routes** stay thin, **controllers** handle HTTP (req/res), **services** hold business logic,
**models** only talk to MongoDB. Other code imports a module through its `index.js` only.

```
CadetX_Phase1/
├── backend/
│   ├── .env / .env.example
│   ├── scripts/                         make-admin.js, seed-categories.js (CLI)
│   └── src/
│       ├── server.js                    start-up: env check, DB connect, seed, listen
│       ├── app.js                       security middleware + mounts every module
│       ├── config/db.js                 database connection
│       ├── shared/                      used by every module
│       │   ├── middleware/              auth (requireAuth/requireRole), requireEligible, validate, objectId, errorHandler
│       │   ├── models/AuditLog.js
│       │   └── utils/                   audit.js, httpError.js
│       └── modules/
│           ├── auth/                    LOGIN SYSTEM: register, OTP, login, refresh, logout, password reset
│           │   ├── controllers/         auth.controller.js
│           │   ├── models/              User, Otp, RefreshToken
│           │   ├── routes/              auth.routes.js
│           │   ├── services/            otp, token, mail
│           │   ├── validators/          auth.schemas.js
│           │   └── index.js
│           ├── admin/                   ADMIN: user list, roles, enable/disable, audit logs
│           │   ├── controllers/  routes/  validators/  index.js
│           ├── eligibility/             PMA ELIGIBILITY CHECK
│           │   ├── controllers/         eligibility.controller.js
│           │   ├── models/              EligibilityAssessment
│           │   ├── routes/              eligibility.routes.js
│           │   ├── services/            eligibility.rules.js (rules engine)
│           │   ├── validators/          eligibility.schemas.js
│           │   └── index.js
│           ├── initials/                INITIAL TEST PRACTICE (Academic, Verbal)
│           │   ├── controllers/         academic.controller.js, verbal.controller.js
│           │   ├── models/              PracticeAttempt
│           │   ├── routes/              academic.routes.js, verbal.routes.js
│           │   ├── services/            practice.service.js (shared engine), academic.service.js
│           │   ├── validators/          practice.schemas.js
│           │   └── index.js             mounts /summary, /academic, /verbal
│           └── mcq/                     MCQ PIPELINE: categories, PDF upload, review, question bank
│               ├── controllers/         category, pdf, review, question
│               ├── middleware/          pdf.upload.js (Multer)
│               ├── models/              Category, PDFDocument, MCQImport, ReviewLog, Question
│               ├── routes/              category, pdf, review, question
│               ├── seeds/               category.seed.js (default categories)
│               ├── services/            pdf-mcq.service.js (PDF text extraction + MCQ parser)
│               ├── validators/          review.schemas.js, mcq.validator.js
│               └── index.js
└── frontend/
    ├── .env.example
    └── src/
        ├── main.jsx, App.jsx            session restore, idle timeout, landing/login/dashboard switch
        ├── styles.css                   global design system
        ├── shared/
        │   ├── components/ui.jsx        Icon, Spinner, Pill, Stat, Empty, Avatar…
        │   ├── data/assets.js           image paths
        │   └── services/client.js       axios, access-token handling, automatic token refresh
        └── modules/                     each: views/ components/ services/ data/ styles/ index.js
            ├── home/                    LandingPage
            ├── auth/                    AuthPage (sign in, register, OTP, forgot/reset password)
            ├── layout/                  Dashboard shell (sidebar, role menus, eligibility lock)
            ├── candidate/               overview, results, profile, ISSB & training roadmap
            ├── eligibility/             EligibilityPage + EligibilityForm/Report components
            ├── initials/                InitialsHub, Academic/Verbal practice, Fitness guide
            ├── admin/                   overview, users, audit logs
            └── mcq/                     PDFUpload, MCQReview, QuestionBank, StudyMaterial
```

## Requirements
- Node.js 18 or newer
- MongoDB Community Server running locally (a standalone install is fine) or a MongoDB Atlas connection string
- Optional SMTP credentials. Without SMTP the OTP codes are printed in the backend terminal.

## Run it

Backend (first terminal):
```bash
cd backend
npm install
copy .env.example .env      # skip if you already have a .env  (macOS/Linux: cp)
npm run dev
```
Expected: `MongoDB connected`, then `CadetX API running on http://localhost:5000`.
Default categories are created automatically on first start (or run `npm run seed`).

Frontend (second terminal):
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173.

## Optional: Continue with Google
1. Open https://console.cloud.google.com, create (or pick) a project.
2. **APIs & Services → OAuth consent screen**: choose *External*, fill in the app name and your email, and add yourself as a test user.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**: type *Web application*.
   Under **Authorized JavaScript origins** add `http://localhost:5173`. No redirect URI is needed.
4. Copy the Client ID (it ends in `.apps.googleusercontent.com`) into **both** files:
   `backend/.env` → `GOOGLE_CLIENT_ID=...` and `frontend/.env` → `VITE_GOOGLE_CLIENT_ID=...`
5. Restart both servers. The "Continue with Google" button appears on the sign-in and sign-up screens.
If the Client ID is left blank, the button is hidden and email/password sign-in works as before.

## Optional: AI personalised fitness plan (OpenRouter)
Initials → Physical Fitness has a **Create my plan** form. A rule engine rates the candidate's current results against the PMA standards, then a free LLM on OpenRouter writes a week-by-week plan, which is validated and saved.
1. Sign in at https://openrouter.ai and create a key at https://openrouter.ai/keys (free models need no credit).
2. Put it in `backend/.env` only (never in the frontend): `OPENROUTER_API_KEY=sk-or-...`
3. Optional: `OPENROUTER_MODELS=` comma-separated model list, tried in order (default `nvidia/nemotron-3.5-super-vl:free,google/gemma-4-31b-it:free,openrouter/free`); `FITNESS_PLAN_DAILY_LIMIT=5` plans per user per day.
4. Restart the backend.
If the key is blank the form shows a "not configured" notice and the rest of the app works as before. Free models are rate-limited by OpenRouter, so a plan can occasionally fail with "try again in a minute".

## Create the first admin
Register and verify an account in the UI, then from `backend`:
```bash
npm run make-admin -- your-email@example.com
```
Log out and in again to see the admin console.

## Using the PDF → MCQ pipeline
1. **PDF to MCQs**: choose a title, a category and a text-based PDF (numbered questions, options A–D, and an "Answer Key" section such as `1-B 2-C`).
2. **MCQ review**: every extracted question is listed. Fix text, options, correct answer, difficulty and subcategory, then **Approve and publish**, **Approve all valid**, or **Reject** (a reason is required). Unsaved edits are saved automatically on single approval.
3. **Question bank**: shows published questions, with search, category filter, and deletion.
4. **Study material**: lists uploaded PDFs with their status and counts.

## API overview
| Area | Endpoints |
|------|-----------|
| Auth | `POST /api/auth/register`, `verify-otp`, `resend-otp`, `login`, `google`, `refresh`, `logout`, `forgot-password`, `reset-password`; `GET /api/auth/me` |
| Admin | `GET /api/admin/users`, `PATCH /api/admin/users/:id/role`, `PATCH /api/admin/users/:id/status`, `GET /api/admin/audit-logs` |
| Categories | `GET /api/categories`, `POST /api/categories` (admin) |
| PDF | `POST /api/admin/pdf/upload` (multipart: `pdf`, `title`, `categoryId`), `GET /api/admin/pdf/documents`, `DELETE /api/admin/pdf/documents/:id` |
| Review | `GET /api/admin/mcqs/pending`, `GET /api/admin/mcqs/stats`, `POST /api/admin/mcqs/approve-all`, `PUT /api/admin/mcqs/:id`, `POST /api/admin/mcqs/:id/approve`, `POST /api/admin/mcqs/:id/reject` |
| Question bank | `GET /api/admin/questions?category=&search=&page=&limit=`, `DELETE /api/admin/questions/:id` |
| Initials | `GET /api/initials/summary`, `GET /api/initials/academic/practice`, `POST /api/initials/academic/submit`, `GET /api/initials/verbal/practice`, `POST /api/initials/verbal/submit`, `GET /api/initials/fitness/plan`, `POST /api/initials/fitness/plan` (AI) |
| Eligibility | `GET /api/eligibility/latest`, `GET /api/eligibility/history`, `POST /api/eligibility/evaluate` |

## Notes
- Set long random `JWT_ACCESS_SECRET` and `OTP_SECRET` values, use HTTPS in production and set `COOKIE_SECURE=true`.
- `.env` holds secrets. Do not commit it or share it.
- Uploaded PDFs are stored in `backend/uploads/pdfs` (change with `UPLOAD_DIR`).
- Scanned (image-only) PDFs are not supported: they contain no text to extract.
