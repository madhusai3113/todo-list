import { AppError } from '../middleware/errorHandler.js';

// Business rules that need stored data: unique names, counts, whether
// a list is completed, and what can change on a completed task.
// Input has already been validated and trimmed by validators.js.
export function createTodoService(store) {
  function findList(listId) {
    const list = store.getList(listId);
    if (!list) {
      throw new AppError(404, 'LIST_NOT_FOUND', 'List not found');
    }
    return list;
  }

  // The task must exist and belong to this list, so a task can't be
  // read or changed through another list's URL.
  function findTask(listId, taskId) {
    findList(listId);
    const task = store.getTask(taskId);
    if (!task || task.listId !== listId) {
      throw new AppError(404, 'TASK_NOT_FOUND', 'Task not found');
    }
    return task;
  }

  // Task names are unique within their list. When a task is renamed,
  // it is skipped, so saving a task with its own name is allowed.
  function ensureTaskNameIsFree(listId, name, taskIdToSkip) {
    const taken = store
      .getTasks(listId)
      .some((task) => task.id !== taskIdToSkip && sameName(task.name, name));

    if (taken) {
      throw new AppError(409, 'DUPLICATE_NAME', 'A task with this name already exists in this list', {
        name: 'A task with this name already exists in this list',
      });
    }
  }

  // Adds the values the ToDo page needs. An empty list is not completed.
  function withCounts(list) {
    const tasks = store.getTasks(list.id);
    const incompleteCount = tasks.filter((task) => !task.completed).length;

    return {
      ...list,
      taskCount: tasks.length,
      incompleteCount,
      isCompleted: tasks.length > 0 && incompleteCount === 0,
    };
  }

  return {
    getLists() {
      return store.getLists().map(withCounts);
    },

    getList(listId) {
      return withCounts(findList(listId));
    },

    createList({ name }) {
      const taken = store.getLists().some((list) => sameName(list.name, name));
      if (taken) {
        throw new AppError(409, 'DUPLICATE_NAME', 'A list with this name already exists', {
          name: 'A list with this name already exists',
        });
      }
      return withCounts(store.createList({ name }));
    },

    deleteList(listId) {
      findList(listId);
      store.deleteList(listId);
    },

    getTasks(listId) {
      findList(listId);
      return store.getTasks(listId);
    },

    createTask(listId, input) {
      findList(listId);
      ensureTaskNameIsFree(listId, input.name);
      return store.createTask({ listId, ...input });
    },

    // A completed task is read-only: the only change allowed is
    // completed itself, so it can be marked incomplete again. A request
    // that also changes other fields is refused as a whole.
    updateTask(listId, taskId, changes) {
      const task = findTask(listId, taskId);
      const editsFields = Object.keys(changes).some((field) => field !== 'completed');

      if (task.completed && editsFields) {
        throw new AppError(
          409,
          'TASK_COMPLETED',
          'A completed task cannot be edited. Mark it incomplete first.',
        );
      }

      if (changes.name !== undefined) {
        ensureTaskNameIsFree(listId, changes.name, taskId);
      }

      return store.updateTask(taskId, changes);
    },

    deleteTask(listId, taskId) {
      findTask(listId, taskId);
      store.deleteTask(taskId);
    },
  };
}

// Names are compared case-insensitively. They are already trimmed.
function sameName(a, b) {
  return a.toLowerCase() === b.toLowerCase();
}
