# To-Do List App

A two-page to-do list app. The **ToDo page** shows all your lists. Each list opens a **Tasks page**, where you can add, complete, edit and delete tasks.

## Requirements

- **Node.js 24**
- **npm**

## Install and run

```bash
git clone <this repository>
cd todo-list-app
nvm use          # optional, switches to Node 24
npm install
npm run dev
```

Then open **http://localhost:3000**.

`npm run dev` starts the Vue client (port 3000) and the Express API (port 8000) together. The client forwards every `/api` request to the API through the Vite proxy, so the browser only talks to port 3000 and no CORS setup is needed.

Data is kept in memory, so it starts empty and resets whenever the API restarts.

## Tech stack

- **Frontend:** Vue 3, Vue Router, Vite
- **Backend:** Node.js, Express 5
- **Storage:** in memory
- **Tests:** Vitest, Supertest and Vue Test Utils

## Scripts

Run these from the repository root.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the API and the client together |
| `npm test` | Runs every test: 101 for the server, then 92 for the client |
| `npm run lint` | Runs ESLint over the whole repo |

## Assumptions

- **Completed list:** a list with at least one task, where every task is complete. An empty list isn't completed.
- **Unique names:** trimmed and compared case-insensitively. List names are unique across the app. Task names are unique within their list.
- **Completed tasks are read-only.** They can be marked incomplete, and then they're editable again.
- **Ticking a task while editing it** closes the edit form and discards the unsaved changes.
- **Past due dates are allowed,** because a task can be overdue. Overdue tasks are flagged.
- **Deleting a list deletes its tasks.**
- **Field limits:** names up to 100 characters, descriptions up to 500.

## Known limitations

- **Data is in memory.** It resets when the API restarts.
- **Last write wins.** If the same task is edited in two tabs at once, the later save overwrites the earlier one.
- **No limit on the number of lists or tasks.** You can create as many to-do lists as you like, and as many tasks in each list. Because the data is in memory, a very large number would use up the server's memory.
- **No pagination.** Each page loads all of its lists or tasks at once, which is fine at personal scale.
- **Request bodies over 100kb** (Express's default limit) return a generic 500 instead of a 413.
- **No end-to-end browser tests.** The API and the components are tested separately, and the full flow was checked by hand.

## API

Base path: `/api`. Request and response bodies are JSON.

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
│   ├── store/           in-memory storage
│   ├── validation/      Joi schemas and the real-date check
│   └── middleware/      the single error handler
└── client/src/
    ├── views/           TodoListsPage, TaskListPage, NotFound
    ├── components/      ListRow, TaskItem, TaskForm, ConfirmDialog, ...
    └── api/api.js       one function per endpoint
```
