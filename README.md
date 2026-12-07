# CadetX Phase 1

Registration with email OTP, login, role-based dashboards, the PDF → MCQ → admin review → question bank pipeline, and modular General Knowledge practice.
Node.js + Express + MongoDB (Mongoose) on the backend, React + Vite on the frontend.

## Folder structure

```
CadetX_Phase1/
├── backend/
│   ├── .env / .env.example
│   ├── scripts/                     make-admin.js, seed-categories.js
│   └── src/
│       ├── server.js, app.js        start-up and route wiring
│       ├── config/                  database connection
│       ├── shared/                  used by every module
│       │   ├── middleware/          auth (requireAuth/requireRole), validate, objectId, errorHandler
│       │   ├── models/AuditLog.js
│       │   └── utils/               audit.js, httpError.js
│       └── modules/
│           ├── auth/                LOGIN SYSTEM: register, OTP, login, refresh, logout, password reset
│           │   ├── models/          User, Otp, RefreshToken
│           │   └── services/        otp, token, mail
│           ├── admin/               ADMIN: user list, roles, enable/disable, audit logs
│           ├── mcq/                 MCQ MODULES
│           │   ├── categories/      category model, API, default seed data
│           │   ├── pdf/             PDF upload, PDF text extraction + MCQ parser
│           │   ├── review/          review queue, edit, approve, bulk approve, reject, validator
│           │   └── questions/       published question bank & deletion
│           └── initials/            INITIAL TEST MODULES
│               └── academic/         15-MCQ sequential Academic (incl. GK) practice & progress
└── frontend/
    ├── .env.example
    └── src/
        ├── main.jsx, App.jsx        session restore, idle timeout + login/dashboard routing
        ├── api/client.js            axios, access-token handling, automatic token refresh
        ├── shared/                  ui.jsx, assets.js
        └── modules/
            ├── auth/                AuthPage (sign in, register, OTP, forgot/reset password)
            ├── layout/              Dashboard shell (sidebar, routing between screens)
            ├── candidate/           candidate overview, practice hub, results, profile
            ├── initials/            modular General Knowledge practice & result review
            ├── admin/               overview, users, audit logs
            └── mcq/                 PDFUpload, MCQReview, QuestionBank, StudyMaterial, mcq.api.js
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
| Auth | `POST /api/auth/register`, `verify-otp`, `resend-otp`, `login`, `refresh`, `logout`, `forgot-password`, `reset-password`; `GET /api/auth/me` |
| Admin | `GET /api/admin/users`, `PATCH /api/admin/users/:id/role`, `PATCH /api/admin/users/:id/status`, `GET /api/admin/audit-logs` |
| Categories | `GET /api/categories`, `POST /api/categories` (admin) |
| PDF | `POST /api/admin/pdf/upload` (multipart: `pdf`, `title`, `categoryId`), `GET /api/admin/pdf/documents`, `DELETE /api/admin/pdf/documents/:id` |
| Review | `GET /api/admin/mcqs/pending`, `GET /api/admin/mcqs/stats`, `POST /api/admin/mcqs/approve-all`, `PUT /api/admin/mcqs/:id`, `POST /api/admin/mcqs/:id/approve`, `POST /api/admin/mcqs/:id/reject` |
| Question bank | `GET /api/admin/questions?category=&search=&page=&limit=`, `DELETE /api/admin/questions/:id` |
| Initials | `GET /api/initials/summary`, `GET /api/initials/academic/practice`, `POST /api/initials/academic/submit`, `GET /api/initials/verbal/practice`, `POST /api/initials/verbal/submit` |
| Eligibility | `GET /api/eligibility/latest`, `GET /api/eligibility/history`, `POST /api/eligibility/evaluate` |

## Notes
- Set long random `JWT_ACCESS_SECRET` and `OTP_SECRET` values, use HTTPS in production and set `COOKIE_SECURE=true`.
- `.env` holds secrets. Do not commit it or share it.
- Uploaded PDFs are stored in `backend/uploads/pdfs` (change with `UPLOAD_DIR`).
- Scanned (image-only) PDFs are not supported: they contain no text to extract.
