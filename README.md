# To-Do List App

A two-page to-do list app. The **ToDo page** shows all your lists. Each list opens a **Tasks page**, where you can add, complete, edit and delete tasks.

## Requirements

- **Node.js 24 or later**
- **npm**
- **MySQL 8.0 or later**, running locally.

## Install and run

1. **Get the code and install:**
   ```bash
   git clone <this repository>
   cd todo-list
   nvm use          # optional, switches to Node 26
   npm install
   ```
2. **Add your MySQL login:**
   ```bash
   cp server/.env.example server/.env
   ```
   Open `server/.env` and set `DB_USER` and `DB_PASSWORD` (and `DB_HOST` / `DB_PORT` if MySQL isn't on `localhost:3306`). The user needs permission to create databases. `root` works.
3. **Start the app:**
   ```bash
   npm run dev
   ```
   Then open **http://localhost:3000**.

On first start, the API creates the `todo` database and its tables by itself. There's nothing to set up in MySQL by hand.

`npm run dev` starts the Vue client (port 3000) and the Express API (port 8000) together. The client forwards every `/api` request to the API through the Vite proxy, so the browser only talks to port 3000 and no CORS setup is needed.

### Settings (`server/.env`)

| Setting | Default | What it does |
|---|---|---|
| `DB_HOST`, `DB_PORT` | `localhost`, `3306` | Where MySQL is running |
| `DB_USER`, `DB_PASSWORD` | `root`, empty | The MySQL login |
| `DB_NAME` | `todo` | The app's database |
| `DB_TEST_NAME` | `todo_test` | A separate database for the tests, so they never touch your data |
| `PORT` | `8000` | The API's port (the client's proxy expects 8000) |

If the API can't reach MySQL, it stops with a message saying what went wrong, such as a wrong password or MySQL not running.

## Tech stack

- **Frontend:** Vue 3, Vue Router, Vite
- **Backend:** Node.js, Express 5, Joi for validation
- **Database:** MySQL 8 with Sequelize (models and migrations)
- **Tests:** Vitest, Supertest and Vue Test Utils

## Scripts

Run these from the repository root.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the API and the client together |
| `npm test` | Runs every test: 104 for the server, then 107 for the client. The server tests need MySQL running. They use the `todo_test` database and empty it before every test. |
| `npm run lint` | Runs ESLint over the whole repo |
| `npm run db:migrate` | Applies any pending migrations. The API also does this every time it starts. |
| `npm run db:migrate:undo` | Undoes the last migration (runs its `down`).

## Enhancements

### MySQL persistence with Sequelize

Lists and tasks are saved in MySQL, so they survive restarts.

**Why:** without a database, every restart lost all your data, which was the app's biggest limitation. Lists and their tasks are naturally relational, so a relational database fits, and MySQL with Sequelize is a common production setup. Setup stays small: add a MySQL login to `server/.env`, and the API creates its database and tables on first start.

### Smaller additions

- **Sort and filter tasks:** show all, active or completed tasks, narrow them to one priority, and sort by date added, due date or priority. Completed tasks always sit below the ones still to do. This makes it quick to see what's next in a long list, and it works in the browser on the tasks already loaded, so it needs no extra requests.
- **Overdue flag:** a task whose due date has passed is marked overdue, based on the user's local date, so it's easy to spot what's late.
- **Confirmation before deleting** a list or a task, because deleting can't be undone, and deleting a list also deletes all its tasks.

- **Responsive layout** for phone-width screens.

## Assumptions

- **Completed list:** a list with at least one task, where every task is complete. An empty list isn't completed.
- **Unique names:** trimmed and compared ignoring case and accents, so `Café` and `cafe` count as the same name. List names are unique across the app. Task names are unique within their list.
- **Completed tasks are read-only.** They can be marked incomplete, and then they're editable again.
- **Ticking a task while editing it** closes the edit form and discards the unsaved changes.
- **Past due dates are allowed,** because a task can be overdue. Overdue tasks are flagged.
- **Deleting a list deletes its tasks.**
- **Field limits:** names up to 100 characters, descriptions up to 500.

## Known limitations

- **Migrations run when the API starts.** That's fine for one server. With several servers, migrations would run as a separate deploy step instead.
- **Last write wins.** If the same task is edited in two tabs at once, the later save overwrites the earlier one.
- **No limit on the number of lists or tasks.** You can create as many to-do lists as you like, and as many tasks in each list.
- **No pagination.** Each page loads all of its lists or tasks at once.
- **No end-to-end browser tests.** The API and the components are tested separately, and the full flow was checked by hand.

## API

Base path: `/api`. Request and response bodies are JSON.

- A **list** is returned as `{ id, name, taskCount, incompleteCount, isCompleted }`.
- A **task** is returned as `{ id, listId, name, description, dueDate, priority, completed }`.
- Ids are numbers. Every error has the shape `{ error: { code, message, fields? } }`.

| Method | Path | Success | Errors |
|---|---|---|---|
| GET | `/lists` | 200, lists with `taskCount`, `incompleteCount` and `isCompleted` | |
| POST | `/lists` `{ name }` | 201 | 400, 409 duplicate name |
| GET | `/lists/:listId` | 200 | 404 |
| DELETE | `/lists/:listId` | 204 (deletes its tasks too) | 404 |
| GET | `/lists/:listId/tasks` | 200 | 404 |
| POST | `/lists/:listId/tasks` `{ name, description, dueDate, priority }` | 201 | 400, 404, 409 duplicate name |
| PATCH | `/lists/:listId/tasks/:taskId` (any of those fields, or `{ completed }`) | 200 | 400, 404, 409 duplicate name or completed task |
| DELETE | `/lists/:listId/tasks/:taskId` | 204 | 404 |

## Project structure

```
todo-list-app/
├── server/src/
│   ├── routes/          HTTP only
│   ├── services/        business rules
│   ├── models/          Sequelize models: List, Task and how they relate
│   ├── db/              connection, migrations/, and the code that runs them
│   ├── validation/      Joi schemas and the real-date check
│   ├── middleware/      the single error handler, the 404 handler
│   ├── errors/          AppError: thrown by validators and the service
│   └── config.js        every setting, read from server/.env
└── client/src/
    ├── views/           TodoListsPage, TaskListPage, NotFound
    ├── components/      ListRow, TaskItem, TaskForm, ConfirmDialog, ...
    └── api/api.js       one function per endpoint
```

## Database

Two tables, created by the migration in `server/src/db/migrations/`:

- **`lists`** (`id`, `name`, `created_at`), with a unique key on `name`
- **`tasks`** (`id`, `list_id`, `name`, `description`, `due_date`, `priority`, `completed`, `created_at`, `updated_at`)
  - `list_id` is a foreign key to `lists` with `ON DELETE CASCADE`, so deleting a list deletes its tasks
  - a unique key on `(list_id, name)`, so task names are unique within a list
  - `priority` is an `ENUM('High', 'Medium', 'Low')`


Migrations are Sequelize migration files (`up` and `down`). On startup, any that haven't run yet are applied in order and recorded in the `SequelizeMeta` table, the same way `sequelize-cli` does it. `npm run db:migrate` and `npm run db:migrate:undo` run them by hand.
