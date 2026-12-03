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

    deleteList(id) {
      lists.delete(id);
    },

    getTasks(listId) {
      return [...tasks.values()]
        .filter((task) => task.listId === listId)
        .map((task) => ({ ...task }));
    },
  };
}
