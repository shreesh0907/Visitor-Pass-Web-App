<div align="center">

# Visitor Pass Management System

**Digital visitor registration, appointments, QR passes, and entry logs.**

<img src="https://img.shields.io/badge/MERN-111827?style=flat-square&labelColor=1f2937" alt="MERN"/> <img src="https://img.shields.io/badge/JWT_Auth-111827?style=flat-square&labelColor=1f2937" alt="JWT Auth"/> <img src="https://img.shields.io/badge/QR_Passes-111827?style=flat-square&labelColor=1f2937" alt="QR Passes"/> <img src="https://img.shields.io/badge/Role-Based_Access-111827?style=flat-square&labelColor=1f2937" alt="Role-Based Access"/>

</div>

---

## Features

- **Authentication:** JWT sessions and bcrypt password hashing.
- **Role-based access:** Admin, security/front-desk, and employee/host workflows.
- **Visitor management:** Register, search, view, and update visitor records. Visitor photos are stored as supplied image URLs.
- **Appointments:** Employees create and manage their own appointments; administrators manage appointment status.
- **Digital passes:** Issue, view, update, and revoke QR-code visitor passes.
- **Check-in / check-out:** Security staff record visitor entry and exit.
- **Dashboard:** View visitor and appointment statistics.

## Roles

| Role | Main permissions |
| --- | --- |
| Admin | Manage staff, view and manage all appointments, manage passes and system records |
| Security | Register visitors, issue and manage passes, scan passes, record check-in/check-out |
| Employee | Create appointments and manage appointments assigned to their account |

Public self-registration creates Employee accounts only. The first administrator is created through a one-time bootstrap token; administrators can provision Security and Employee accounts afterward.

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, React Router, Tailwind CSS, Axios |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt |
| Utilities | QR code generation and scanning, PDF generation |

## Project structure

```text
Visitor-Pass-Web-App/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   └── index.js
└── frontend/
    └── src/
        ├── api/
        ├── components/
        ├── context/
        └── pages/
```

## Getting started

Requirements: Node.js, npm, and a running MongoDB instance.

### 1. Clone the repository

```bash
git clone https://github.com/shreesh0907/Visitor-Pass-Web-App.git
cd Visitor-Pass-Web-App
```

### 2. Configure the backend

Copy `backend/.env.example` to `backend/.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/visitor_pass
SECRET=replace_with_a_long_random_jwt_secret
ADMIN_BOOTSTRAP_TOKEN=replace_with_a_one_time_random_bootstrap_token
CORS_ORIGINS=http://localhost:5173
```

Install dependencies and start the API:

```bash
cd backend
npm ci
npm run dev
```

### 3. Create the first administrator

With `ADMIN_BOOTSTRAP_TOKEN` configured on the backend, send a request to `POST /api/auth/bootstrap-admin` with the header `x-admin-bootstrap-token` and a JSON body containing `name`, `email`, and a strong `password`. The endpoint refuses to create another administrator once one exists. Remove the bootstrap token from the server environment after the first administrator is created.

Administrators can create Security and Employee accounts through the protected `POST /api/auth/staff` endpoint.

### 4. Configure and start the frontend

Copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000
```

In a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open the local Vite URL printed in the terminal. For deployment, set `VITE_API_URL` to the backend origin and configure the backend's `CORS_ORIGINS` with the exact frontend origin.

## API overview

All API routes are mounted under `/api`.

| Resource | Methods and routes |
| --- | --- |
| Authentication | `POST /auth/register`, `POST /auth/login`, `POST /auth/bootstrap-admin`, `POST /auth/staff` |
| Visitors | `GET/POST /visitors`, `GET/PUT/DELETE /visitors/:id` |
| Appointments | `GET/POST /appointments`, `GET/PUT/DELETE /appointments/:id` |
| Passes | `GET/POST /passes`, `GET/PUT/DELETE /passes/:id` |
| Check logs | `GET /checklogs`, `POST /checklogs/checkin`, `POST /checklogs/checkout` |

Protected routes require a Bearer token and the role permitted by the route. Employee appointment queries are scoped to the authenticated employee. Visitor and appointment records with linked pass/history records cannot be deleted, preserving the audit trail.

## Development checks

- Backend syntax checks: run automatically in GitHub Actions.
- Backend unit tests: `cd backend && npm test`.
- Frontend lint: `cd frontend && npm run lint`.
- Frontend production build: `cd frontend && npm run build`.

## Security notes

Password hashes are excluded from normal user queries and populated user records. Keep real credentials in local environment files. Do not commit `.env` files, expose JWT secrets, or share the administrator bootstrap token. Use HTTPS and strong, unique secrets in production.

---

Built as a full-stack web development project.

