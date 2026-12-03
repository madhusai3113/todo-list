import { AppError } from '../middleware/errorHandler.js';

// Business rules that need stored data: unique names, counts and
// whether a list is completed. Input has already been validated and
// trimmed by validators.js before it gets here.
export function createTodoService(store) {
  function findList(listId) {
    const list = store.getList(listId);
    if (!list) {
      throw new AppError(404, 'LIST_NOT_FOUND', 'List not found');
    }
    return list;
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
  };
}

// Names are compared case-insensitively. They are already trimmed.
function sameName(a, b) {
  return a.toLowerCase() === b.toLowerCase();
}
