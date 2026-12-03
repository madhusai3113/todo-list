import { randomUUID } from 'node:crypto';

// Plain storage with no business rules. Data lives in memory, so it
// resets when the server restarts.
export function createMemoryStore() {
  const lists = new Map();
  const tasks = new Map();

  return {
    getLists() {
      return [...lists.values()].map((list) => ({ ...list }));
    },

    getList(id) {
      const list = lists.get(id);
      return list && { ...list };
    },

    createList({ name }) {
      const list = { id: randomUUID(), name, createdAt: new Date().toISOString() };
      lists.set(list.id, list);
      return { ...list };
    },

    // Deleting a list also deletes its tasks.
    deleteList(id) {
      lists.delete(id);
      for (const task of tasks.values()) {
        if (task.listId === id) {
          tasks.delete(task.id);
        }
      }
    },

    getTasks(listId) {
      return [...tasks.values()]
        .filter((task) => task.listId === listId)
        .map((task) => ({ ...task }));
    },

    getTask(id) {
      const task = tasks.get(id);
      return task && { ...task };
    },

    createTask({ listId, name, description, dueDate, priority }) {
      const now = new Date().toISOString();
      const task = {
        id: randomUUID(),
        listId,
        name,
        description,
        dueDate,
        priority,
        completed: false,
        createdAt: now,
        updatedAt: now,
      };
      tasks.set(task.id, task);
      return { ...task };
    },

    updateTask(id, changes) {
      const task = { ...tasks.get(id), ...changes, updatedAt: new Date().toISOString() };
      tasks.set(id, task);
      return { ...task };
    },

    deleteTask(id) {
      tasks.delete(id);
    },
  };
}
