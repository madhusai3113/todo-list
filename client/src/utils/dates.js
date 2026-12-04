function todayLocal(now) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}


export function isOverdue(task, now = new Date()) {
  return !task.completed && task.dueDate < todayLocal(now);
}

// Built from parts: new Date('2026-01-23') would be read as UTC and show 22 Jan west of UTC.
export function formatDueDate(dueDate, locale = undefined) {
  const [year, month, day] = dueDate.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(year, month - 1, day),
  );
}
