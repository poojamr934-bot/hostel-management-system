# 🏠 Hostel Student Management System

A full-stack web application for managing hostel students, 
leave requests, and meal attendance.

## Tech Stack
- **Backend:** Python 3.11, Django 4.2, Django REST Framework, JWT
- **Frontend:** React 18, Vite, Tailwind CSS, React Query
- **Database:** SQLite (dev) / PostgreSQL (prod)

## Features
- Role-based dashboards for Warden and Student
- Complete leave lifecycle management
- Time-gated meal attendance tracking
- Excel report generation
- JWT authentication with auto token refresh

## Run Locally

### Backend
```bash
cd backend
venv\Scripts\activate
python manage.py runserver
```

### Frontend
```bash
cd frontend
npm run dev
```

## Login Credentials
| Role | Username | Password |
|---|---|---|
| Warden | warden1 | Warden@123 |
| Student | stu001 | Student@123 |