# Task Manager

A React/Vite task manager with an Express, Prisma, and PostgreSQL API.

## Requirements

- Docker Desktop for the one-command Windows setup.
- For manual setup: Node.js 20.19+ or 22.12+ and PostgreSQL.

## One-command setup (Windows)

Start Docker Desktop, open PowerShell in the repository folder, and run:

```powershell
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

The script builds the API and frontend containers, starts an isolated PostgreSQL database,
runs migrations and seed data, waits for the app to respond, and opens it at
`http://localhost:5173`. It does not require Node.js or PostgreSQL to be installed on the
host, but Docker Desktop must be installed and running.

The database is exposed on port `5433` so it does not conflict with a host PostgreSQL
instance already using port `5432`. The generated local connection password is kept in the
Git-ignored root `.env` file. Keep that file while retaining the database volume.

Stop the containers with `docker compose down`; the database volume is preserved. To
remove the local database and start fresh next time, run `docker compose down --volumes`.

## Configure and run

1. Create a PostgreSQL database named `task_manager` (or choose another name).
2. Copy `api/.env.example` to `api/.env` and set `DATABASE_URL` to your PostgreSQL connection string.
3. Install dependencies in `api/` and `ui/`:

   ```sh
   cd api
   npm install
   cd ../ui
   npm install
   ```

4. Apply migrations and seed the sample team and tasks:

   ```sh
   cd ../api
   npm run db:migrate
   npm run db:seed
   ```

   The seed is safe to rerun: it upserts the sample users and tasks by their stable IDs.
   The database seed records live in `api/prisma/seedData.ts`; the frontend loads users
   and tasks from the API. The old fixture snapshot is kept locally in `archieve/`, which
   is intentionally ignored by Git and is not required to run the application.
5. Start the API and frontend in separate terminals:

   ```sh
   cd api
   npm run dev
   ```

   ```sh
   cd ui
   npm run dev
   ```

The API listens on port `5000` by default. Set `PORT` or comma-separated `UI_ORIGIN` in
`api/.env` to override the defaults. Authentication is intentionally omitted for this
assignment; seeded team members are selectable assignees in a shared workspace.
The frontend uses the user ID in `VITE_CURRENT_USER_ID` as its demo identity (defaults to
`kunal`); it loads that user's profile and tasks from the database.
To use another database user, copy `ui/.env.example` to `ui/.env` and set
`VITE_CURRENT_USER_ID` to that user's ID.

## API

All routes are under `/api`. Successful responses use a `data` field; task-list responses
also include pagination metadata. Errors use `{ "error": { "code", "message" } }`.

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check API and database connectivity |
| GET | `/api/users` | List assignable team members |
| GET | `/api/tasks` | Search, filter, sort, and paginate tasks |
| GET | `/api/tasks/:id` | Read one task |
| POST | `/api/tasks` | Create a task |
| PATCH | `/api/tasks/:id` | Update supplied task fields |
| DELETE | `/api/tasks/:id` | Delete a task |
| GET | `/api/dashboard/summary?period=week` | Task counts, selected-period progress, overdue tasks, and team workload |

Task-list query parameters: `page` (1-based), `pageSize` (1–100), `search`, `status`,
`priority`, `assigneeId`, `due` (`any`, `overdue`, `dueIn7Days`, `thisMonth`), `sortBy`
(`dueDate`, `priority`, `status`, `taskName`, `assignee`), and `sortOrder` (`asc`, `desc`).
Sorting defaults to due date ascending. The response shape is:

The dashboard summary accepts `period=week|month` for task progress by due date; it defaults
to `month`, and weeks begin on Monday.

```json
{
  "data": [],
  "pagination": { "page": 1, "pageSize": 8, "total": 16, "totalPages": 2 }
}
```

Example:

```sh
curl "http://localhost:5000/api/tasks?page=1&pageSize=8&sortBy=dueDate&sortOrder=asc"
```

The frontend reads task and team data from the API, including server-side filtering and
pagination.

