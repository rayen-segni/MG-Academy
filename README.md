# MG-Academy

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-663399?style=for-the-badge&logo=css&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Alpine.js](https://img.shields.io/badge/Alpine.js-8BC0D0?style=for-the-badge&logo=alpinedotjs&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)

A web platform for a training center to present its courses, manage its learners and issue verifiable certificates.

**Website:** https://mg-trainingcenter.com

## The Problem

Training centers often handle course promotion, enrollments and certificates through separate, manual channels. Learners struggle to find up-to-date information, staff lose time on administration, and paper certificates are hard to authenticate and easy to forge.

MG-Academy brings all of this into one platform. Visitors discover the offer, students follow their enrollments and certificates, administrators manage everything from a dashboard, and anyone can check that a certificate is genuine by scanning its QR code.

## Features

### Visitors
- Browse and search the course catalog and view course details
- Read the center's news and discover its services
- Verify a certificate by its code or QR code
- Use the site in English, French or Arabic (with right-to-left layout)
- Choose a light, dark or system theme

### Students
- Create an account and sign in securely
- Enroll in courses and follow enrollments from a personal dashboard
- View and download certificates
- Manage their profile

### Administrators
- Dashboard with an overview of the platform
- Manage users, courses, news and services
- Manage enrollments, including enrolling a student manually
- Issue, update, revoke and delete certificates, each with a unique QR code

## Project Setup

**Prerequisites:** Python 3.10+, PostgreSQL and Git.

### 1. Clone the repository

```bash
git clone https://github.com/rayen-segni/MG-Academy.git
cd MG-Academy/backend
```

### 2. Install the backend

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 3. Configure the environment

Create an empty PostgreSQL database, then add a `backend/.env` file:

```env
DATABASE_HOSTNAME=localhost
DATABASE_PORT=5432
DATABASE_NAME=mg_academy
DATABASE_USERNAME=your_db_user
DATABASE_PASSWORD=your_db_password
SECRET_KEY=your_secret_key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
REFRESH_TOKEN_EXPIRE_MINUTES=10080
CERT_BASE_URL=http://localhost:8000
```

### 4. Run the backend

```bash
alembic upgrade head
bash run_serv.sh
```

The API runs at `http://localhost:8000`, with its documentation at `/docs`.

### 5. Run the frontend

In `frontend/config.js`, set `BACKEND_BASE_URL` to `http://localhost:8000`. Then, from a second terminal at the project root:

```bash
cd frontend
python3 -m http.server 5500
```

Open `http://localhost:5500`.

### 6. Create the first administrator

Register an account on the site, then run this on the database:

```sql
UPDATE users SET role_id = 1 WHERE email = 'you@example.com';
```

Sign out and sign in again to access the admin area.
