export const TASK_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
];

export const PRIORITY_FILTERS = [
  { value: 'all', label: 'All priorities' },
  { value: 'High', label: 'High' },
  { value: 'Medium', label: 'Medium' },
  { value: 'Low', label: 'Low' },
];

export const TASK_SORTS = [
  { value: 'added', label: 'Date added' },
  { value: 'dueDate', label: 'Due date' },
  { value: 'priority', label: 'Priority' },
];

const PRIORITY_ORDER = { High: 1, Medium: 2, Low: 3 };

export function filterTasks(tasks, filter, priority) {
  return tasks.filter((task) => {
    if (filter === 'active' && task.completed) {
      return false;
    }
    if (filter === 'completed' && !task.completed) {
      return false;
    }
    if (priority !== 'all' && task.priority !== priority) {
      return false;
    }
    return true;
  });
}

// Completed tasks always go after the ones still to do. Tasks that tie keep
// the order they were added in, because sort() keeps equal items in place.
export function sortTasks(tasks, sortBy) {
  const sorted = [...tasks];

  sorted.sort((a, b) => {
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }
    if (sortBy === 'dueDate') {
      // YYYY-MM-DD strings sort correctly as text.
      return a.dueDate.localeCompare(b.dueDate);
    }
    if (sortBy === 'priority') {
      return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
    }
    return 0;
  });

  return sorted;
}
