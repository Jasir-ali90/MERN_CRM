# CRM & Sales Lead Management System (MERN)

A local full-stack CRM for managing contacts, companies, leads, deals, activities,
follow-ups, file attachments, notifications and sales reports. Built with
React, Node.js/Express, MongoDB (local) and Mongoose, with JWT authentication
and role-based access for **Admin**, **Sales Manager** and **Sales Representative**.

> Local development project — no online deployment, no real customer data.

## Features

- **Auth & roles** — JWT login, bcrypt password hashing, change password, protected
  routes on both frontend and backend, role-based authorization, admin can
  create/activate/deactivate accounts, users manage their own profile.
- **Contacts & Companies** — CRUD, archive/restore, connect contact to company,
  duplicate-email rejection, search/filter/sort/server-side pagination.
- **Leads** — manual creation + assignment, priority/status, full **assignment
  history**, reassignment by Admin/Manager, **conversion** into contact + company +
  deal with duplicate prevention.
- **Pipeline & Deals** — table + **Kanban board with drag-and-drop** stage changes,
  probability auto-set per stage (10/30/55/75/100/0), Lost requires a reason,
  Won records the actual close date, every stage change recorded in history.
- **Activities & follow-ups** — calls/meetings/emails/notes/tasks, due dates with
  reminders, **overdue / due-today / upcoming** buckets, completion preserved in
  history, chronological timeline on lead pages.
- **Attachments** — upload proposals/quotations (PDF, Word, Excel, CSV, TXT, PNG,
  JPG), type + 5 MB size validation, download only via authenticated endpoint.
- **Search, filters, pagination** — global search plus per-entity server-side
  filters and sorting; filters persist between list and detail pages.
- **Dashboards & reports** — totals, pipeline + weighted pipeline value, leads by
  source/status, deals by stage, monthly won revenue, conversion rate, activity by
  user, overdue follow-ups, deals closing soon; date-range + per-user filters.
  **All financial/report calculations run on the backend.**
- **Notifications** — lead assigned, follow-up due, stage changed, Won/Lost deals,
  account deactivated; bell with unread count (30s polling).

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React (CRA), Redux Toolkit, React Router, Axios, @hello-pangea/dnd, lucide-react, custom CSS |
| Backend | Node.js, Express 5, Mongoose, JWT, bcryptjs, multer, cors |
| Database | MongoDB (local) |

## Project Structure

```
MERN_CRM/
├── backend/
│   ├── config/db.js           # MongoDB connection
│   ├── controllers/           # Business logic (auth, users, contacts, leads, deals...)
│   ├── middleware/            # JWT auth, role guard, error handler, multer upload
│   ├── models/                # User, Contact, Company, Lead, Deal, Activity, Attachment, Notification
│   ├── routes/                # REST route definitions
│   ├── seed/seed.js           # Sample data + test accounts
│   ├── server.js              # Express entry point
│   ├── test-api.js            # Automated API smoke tests (26 checks)
│   └── uploads/               # Uploaded files (created at runtime, not public)
├── frontend/
│   └── src/
│       ├── api/axios.js       # Axios instance + auth/error interceptors
│       ├── components/        # Layout, ProtectedRoute, UI kit, toasts, search
│       ├── pages/             # All application pages
│       ├── store/             # Redux Toolkit slices
│       └── styles/global.css  # Custom CSS design system
├── POSTMAN_COLLECTION.json
└── README.md
```

## Installation & Running (local)

Prerequisites: **Node.js 18+** and **MongoDB Community Server** running locally.

### 1. Backend

```bash
cd backend
npm install
copy .env.example .env        # (Windows) then edit values if needed
npm run seed                  # creates test accounts + sample data
npm run dev                   # starts API on http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
npm start                     # opens http://localhost:3000
```

### Test Accounts (created by the seed script)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@crm.test` | `Password123!` |
| Sales Manager | `manager@crm.test` | `Password123!` |
| Sales Representative | `rep@crm.test` | `Password123!` |
| Sales Representative | `rep2@crm.test` | `Password123!` |

All sample data is fictional (example.com emails, invented companies).

## API Overview

Base URL: `http://localhost:5000/api` — all routes (except `/auth/login`) require
the `Authorization: Bearer <token>` header. Import `POSTMAN_COLLECTION.json` into
Postman; the login requests automatically store tokens in collection variables.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/login`, `GET /auth/me`, `POST /auth/change-password`, `PUT /auth/profile` |
| Users | `GET/POST /users`, `PUT /users/:id`, `PATCH /users/:id/activate|deactivate` |
| Contacts | `GET/POST /contacts`, `GET/PUT /contacts/:id`, `PATCH /contacts/:id/archive|restore` |
| Companies | `GET/POST /companies`, `GET/PUT /companies/:id`, `PATCH /companies/:id/archive|restore` |
| Leads | `GET/POST /leads`, `GET/PUT /leads/:id`, `PATCH /leads/:id/assign`, `POST /leads/:id/convert` |
| Deals | `GET/POST /deals`, `GET/PUT /deals/:id`, `PATCH /deals/:id/stage` |
| Activities | `GET/POST /activities`, `PUT /activities/:id`, `PATCH /activities/:id/complete`, `GET /activities/timeline`, `GET /activities/follow-ups` |
| Attachments | `POST /attachments` (multipart), `GET /attachments`, `GET /attachments/:id/download`, `DELETE /attachments/:id` |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` |
| Dashboard | `GET /dashboard?from&to&userId`, `GET /reports?from&to&userId`, `GET /search?q=` |

### Automated API tests

With MongoDB + the server running:

```bash
cd backend
node test-api.js
```

Covers the assignment testing checklist: unauthorized access blocked, duplicate
emails rejected, reassignment + history, conversion dedupe, Lost/Won validation,
follow-up buckets, filters + pagination, dashboard totals, search, role limits.

## Role Permissions Summary

| Capability | Admin | Sales Manager | Sales Rep |
|---|---|---|---|
| Manage user accounts | ✅ | view only | — |
| View all leads/deals | ✅ | ✅ | own only |
| Reassign leads | ✅ | ✅ | — |
| Convert leads | ✅ | ✅ | ✅ |
| Move deal stages | ✅ | ✅ | own only |
| Reports | ✅ | ✅ | — |
| Contacts/companies | ✅ | ✅ | ✅ |

## Known Issues / Limitations

1. **Notifications use 30-second polling** rather than WebSockets — acceptable for
   a local demo, slight delay possible.
2. **JWT is stored in localStorage** — simple for local development; not hardened
   against XSS (no refresh-token flow).
3. **Deal detail page is planned but not built** — stage history is recorded and
   available via the API; the pipeline table/Kanban covers stage moves.
4. **Drag-and-drop stage change for Lost deals** prompts for the reason in a modal
   instead of validating mid-drag (drag reverts if the modal is cancelled).
5. **File uploads are stored on local disk** (`backend/uploads/`) with
   authenticated download only; no virus scanning.
6. **No automated frontend unit tests** — testing was manual (UI) plus the
   automated backend API test suite.
7. The dashboard bar charts are lightweight CSS visualizations, not a chart library.

## Submission Notes

- Developed and tested fully locally (MongoDB on `localhost:27017`, API on 5000,
  frontend on 3000).
- `.env.example` files included for both folders — no real secrets committed.
- Run `npm run seed` in `backend/` before first use.

