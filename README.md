# Visitor Pass Management System

A full-stack MERN application for digitising visitor registration and front-desk workflows. It brings visitor records, appointments, digital passes and entry/exit logs into one web application.

## Features

- **Role-based access:** Admin, security/front desk and employee workflows.
- **Visitor management:** Register, search and manage visitor records.
- **Appointments:** Create, review and track visitor appointments.
- **Digital passes:** Generate and manage QR-code visitor passes.
- **Check-in / check-out:** Record visitor entry and exit.
- **Dashboard:** View visitor and appointment information.

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, React Router, Tailwind CSS, Axios |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt |
| Utilities | QR code generation, QR scanning, PDF generation |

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

### 1. Clone the repository

```bash
git clone https://github.com/shreesh0907/Visitor-Pass-Web-App.git
cd Visitor-Pass-Web-App
```

### 2. Configure the backend

Copy `backend/.env.example` to `backend/.env` and configure the values:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/visitor_pass
SECRET=replace_with_a_long_random_jwt_secret
ADMIN_BOOTSTRAP_TOKEN=replace_with_a_one_time_random_bootstrap_token
CORS_ORIGINS=http://localhost:5173
```

The API uses `SECRET` to sign JWTs. Public self-registration creates Employee accounts only. To create the first administrator, start the backend with `ADMIN_BOOTSTRAP_TOKEN` configured and call `POST /api/auth/bootstrap-admin` with that value in the `x-admin-bootstrap-token` header and the new admin's name, email and strong password. Remove the bootstrap token from the environment after the first admin is created. Administrators can then provision Security and Employee accounts through `POST /api/auth/staff`.

Install dependencies and start the API:

```bash
cd backend
npm ci
npm run dev
```

### 3. Configure the frontend

Copy `frontend/.env.example` to `frontend/.env` and point it to the backend origin (without an extra `/api` suffix):

```env
VITE_API_URL=http://localhost:5000
```

In a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open the local Vite URL printed in the terminal.

## API overview

The API is mounted under `/api`.

| Resource | Methods | Route |
| --- | --- | --- |
| Authentication | POST | `/api/auth/register`, `/api/auth/login` |
| Visitors | GET, POST, GET/PUT/DELETE by ID | `/api/visitors` |
| Appointments | GET, POST, GET/PUT/DELETE by ID | `/api/appointments` |
| Passes | GET, POST, GET/PUT/DELETE by ID | `/api/passes` |
| Check logs | POST | `/api/checklogs/checkin`, `/api/checklogs/checkout` |

Protected routes require authentication and role permissions. Check the route files for the exact access rules and request payloads.

## Development

- Backend: `cd backend && npm run dev`
- Frontend: `cd frontend && npm run dev`
- Frontend production build: `cd frontend && npm run build`
- Frontend lint: `cd frontend && npm run lint`

## Notes

This project requires a MongoDB connection and environment variables to run the complete stack. Configure `CORS_ORIGINS` to the exact frontend origin(s). Keep real credentials in local environment files; do not commit them.

---

Built as a full-stack web development project.
