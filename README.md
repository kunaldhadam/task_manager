# Task Manager

A React/Vite task manager with an Express, Prisma, and PostgreSQL API.

## 1. Use the hosted application

**Live application URL:** _Add the deployed URL here after hosting._

Open the link in a browser. No installation is required.

## 2. Run with Git and Docker (Windows)

This is the recommended local setup. It requires Git and Docker Desktop, but does not
require Node.js or PostgreSQL to be installed on the host.

Repository: [github.com/kunaldhadam/task_manager](https://github.com/kunaldhadam/task_manager)

Start Docker Desktop, open PowerShell, and run:

```powershell
git clone https://github.com/kunaldhadam/task_manager.git
Set-Location task_manager
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

The script builds the API and frontend containers, starts PostgreSQL, applies migrations,
loads the sample data, waits for the services, and opens the app at
`http://localhost:5173`.

The database is available on port `5433` to avoid conflicting with a PostgreSQL service
already using the default port `5432`. The script creates a random local database password
in the Git-ignored root `.env` file. Keep that file if you want to retain the database
volume between runs.

To stop the app while preserving its database:

```powershell
docker compose down
```

To remove the local database and start fresh next time:

```powershell
docker compose down --volumes
```

## 3. Install and run manually

Use this option if you prefer to run the API and frontend directly on your machine.

### Prerequisites

- Node.js 20.19+ or 22.12+
- PostgreSQL
- Git

### Clone the repository

```powershell
git clone https://github.com/kunaldhadam/task_manager.git
Set-Location task_manager
```

### Create and configure the database

Create a PostgreSQL database named `task_manager` using pgAdmin or `psql`:

```sql
CREATE DATABASE task_manager;
```

In PowerShell, copy the API environment template:

```powershell
Copy-Item api\.env.example api\.env
```

Edit `api/.env` and set `DATABASE_URL` to match your local PostgreSQL username and
password. For example:

```env
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/task_manager?schema=public"
```

Replace `your_password` with your PostgreSQL password. If it contains URL-reserved
characters, URL-encode them in the connection string.

### Install dependencies, migrate, and seed

From the repository root, install each package:

```powershell
Set-Location api
npm ci
Set-Location ..\ui
npm ci
```

Apply the database migrations and load the sample team and tasks:

```powershell
Set-Location ..\api
npm run db:migrate
npm run db:seed
```

The seed creates 4 team members and 16 tasks. Its source is
[`api/prisma/seedData.ts`](./api/prisma/seedData.ts), and rerunning it upserts those
records by stable IDs.

### Start the application

Open two terminals from the repository root.

Terminal 1 - API:

```powershell
Set-Location api
npm run dev
```

Terminal 2 - frontend:

```powershell
Set-Location ui
npm run dev
```

Open `http://localhost:5173`. The API listens on `http://localhost:5000`. Authentication
is intentionally omitted for this assignment; the frontend uses the seeded user ID
`kunal` by default. To use another database user, copy `ui/.env.example` to `ui/.env` and
set `VITE_CURRENT_USER_ID` to that user's ID.

## API reference

All endpoints are under `/api`. Task-list filtering, sorting, and pagination are handled
server-side.

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check API and database connectivity |
| GET | `/api/users` | List assignable team members |
| GET | `/api/tasks` | Search, filter, sort, and paginate tasks |
| GET | `/api/tasks/:id` | Read one task |
| POST | `/api/tasks` | Create a task |
| PATCH | `/api/tasks/:id` | Update supplied task fields |
| DELETE | `/api/tasks/:id` | Delete a task |
| GET | `/api/dashboard/summary?period=week` | Task counts, progress, overdue tasks, and team workload |

Task-list query parameters include `page`, `pageSize` (1-100), `search`, `status`,
`priority`, `assigneeId`, `due`, `sortBy`, and `sortOrder`. The dashboard accepts
`period=week|month` for task progress by due date.
