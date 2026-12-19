# ExaminationSite

Online Examination and Student Performance Analysis System.
Built for the MCA project synopsis: **Spring Boot + Spring Data JPA/Hibernate + MySQL** on the back end, **React + Chart.js** on the front end.

## What it does

| Module | Who | What |
|---|---|---|
| Registration / Login | Admin, Student | Role-based JWT authentication, BCrypt passwords |
| Students Updation | Admin | Add, edit, delete students, activate or deactivate logins |
| Tests Updation | Admin | Create exams, subjects and topics, add/edit/delete multiple-choice questions, set duration and maximum marks, publish or unpublish |
| Examination | Student | Pick a subject, take a timed exam, answer sheet navigator, auto-submit when time runs out, automatic scoring |
| Performance | Student | Scores, history, cumulative score, attempts, average / min / max, subject comparison, strengths and focus areas |
| Reports | Admin, Student | Student-wise, subject-wise and exam-wise statistics with charts, CSV export |

## Requirements

- Java 17+
- Maven 3.8+
- Node.js 18+
- MySQL 8 (or Docker, see below)

## Run it

### 1. Database

Either use your own MySQL, or start one with Docker:

```bash
docker compose up -d
```

The default connection is `root` / `root` on `localhost:3306`. The database `examinationsite` and all tables are created automatically on first start.
To use other credentials, set environment variables `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, or edit `backend/src/main/resources/application.properties`.

### 2. Backend (port 8080)

```bash
cd backend
mvn spring-boot:run
```

On the first run it loads demo data: four sample exams (20 questions) and past results for four students, so the charts are not empty. Set `SEED_DEMO_DATA=false` to turn this off.

### 3. Frontend (port 5173)

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>.

## Demo accounts

| Role | Username | Password |
|---|---|---|
| Administrator | `admin` | `Admin@123` |
| Student | `student` | `Student@123` |
| Other students | `priya`, `arjun`, `meera` | `Student@123` |

Registering a new **administrator** on the sign-in page needs the administrator code `ADMIN2026` (change it with the `ADMIN_CODE` environment variable).

## Project layout

```
examinationsite/
├── backend/                     Spring Boot application
│   └── src/main/java/com/examinationsite/
│       ├── config/              security, JWT, error handling, demo data
│       ├── model/               JPA entities (users, students, subjects, tests, questions, options,
│       │                        exam_attempts, student_answers, results)
│       ├── repository/          Spring Data JPA repositories
│       ├── dto/                 request and response records
│       ├── service/             business logic, grading, statistics
│       └── controller/          REST endpoints
├── frontend/                    React (Vite) application
│   └── src/
│       ├── pages/admin/         dashboard, students, subjects, exams, exam editor, reports
│       ├── pages/student/       home, exam list, exam room, result review, performance
│       └── styles.css           design tokens and all styling
├── database/schema.sql          reference schema (Hibernate creates the tables itself)
└── docker-compose.yml           MySQL only
```

## REST API summary

All endpoints except login and register need the header `Authorization: Bearer <token>`.

```
POST  /api/auth/register            POST  /api/auth/login            GET /api/auth/me

ADMIN
GET   /api/admin/overview           GET   /api/admin/results?examId=&studentId=
GET   /api/admin/reports/students | subjects | exams
GET/POST /api/admin/students        PUT/DELETE /api/admin/students/{id}      PATCH .../{id}/active?value=
GET/POST /api/admin/subjects        DELETE /api/admin/subjects/{id}
GET/POST /api/admin/exams           GET/PUT/DELETE /api/admin/exams/{id}     PATCH .../{id}/publish?value=
POST  /api/admin/exams/{id}/questions       PUT/DELETE /api/admin/questions/{id}

STUDENT
GET   /api/student/subjects         GET  /api/student/exams?subjectId=
POST  /api/student/exams/{id}/start         POST /api/student/attempts/{id}/submit
GET   /api/student/results          GET  /api/student/results/{attemptId}
GET   /api/student/performance
```

## How scoring works

Each question has a weight (default 1). The score is `earned weight / total weight × the exam's maximum marks`, so the maximum marks you set on an exam is always the top possible score. The server owns the clock: an attempt ends at `start + duration`, answers arriving more than 30 seconds late are ignored, and an abandoned attempt is closed with no answers the next time the student starts that exam.

## Notes

- Answers are chosen client-side and graded on the server. The correct answer is never sent to the browser while an exam is in progress.
- Deleting a question removes the recorded answers for it, and deleting an exam or a student removes their results too.
- Before deploying, change `JWT_SECRET` and `ADMIN_CODE`, and set `SEED_DEMO_DATA=false`.
- To serve everything from one port, run `npm run build` in `frontend/` and host `frontend/dist` with any web server that proxies `/api` to port 8080.

## Ideas from the synopsis for later

Randomised questions, negative marking, proctoring, email/SMS notifications, PDF reports, leaderboards.
