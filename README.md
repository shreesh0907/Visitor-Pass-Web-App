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

Create `backend/.env`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Install dependencies and start the API:

```bash
cd backend
npm install
npm run dev
```

### 3. Configure the frontend

Create `frontend/.env` and point it to the backend URL:

```env
VITE_API_URL=http://localhost:5000
```

In a second terminal:

```bash
cd frontend
npm install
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

This project requires a MongoDB connection and environment variables to run the complete stack. Keep real credentials in local environment files; do not commit them.

---

Built as a full-stack web development project.
