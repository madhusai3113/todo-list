import { describe, it, expect } from 'vitest';
import { filterTasks, sortTasks } from '../src/utils/tasks.js';

function task(name, overrides = {}) {
  return { name, dueDate: '2026-12-31', priority: 'Medium', completed: false, ...overrides };
}

function names(tasks) {
  return tasks.map((t) => t.name);
}

const milk = task('Milk', { dueDate: '2026-12-20', priority: 'Low' });
const bread = task('Bread', { dueDate: '2026-12-10', priority: 'High', completed: true });
const eggs = task('Eggs', { dueDate: '2026-12-15', priority: 'High' });
const tea = task('Tea', { dueDate: '2026-12-01', priority: 'Medium' });

describe('filterTasks', () => {
  const tasks = [milk, bread, eggs];

  it('keeps every task for "all"', () => {
    expect(names(filterTasks(tasks, 'all', 'all'))).toEqual(['Milk', 'Bread', 'Eggs']);
  });

  it('keeps only tasks still to do for "active"', () => {
    expect(names(filterTasks(tasks, 'active', 'all'))).toEqual(['Milk', 'Eggs']);
  });

  it('keeps only done tasks for "completed"', () => {
    expect(names(filterTasks(tasks, 'completed', 'all'))).toEqual(['Bread']);
  });

  it('keeps only tasks with the chosen priority', () => {
    expect(names(filterTasks(tasks, 'all', 'High'))).toEqual(['Bread', 'Eggs']);
    expect(names(filterTasks(tasks, 'all', 'Low'))).toEqual(['Milk']);
    expect(names(filterTasks(tasks, 'all', 'Medium'))).toEqual([]);
  });

  it('combines the status and priority filters', () => {
    expect(names(filterTasks(tasks, 'active', 'High'))).toEqual(['Eggs']);
  });
});

describe('sortTasks', () => {
  const tasks = [milk, bread, eggs, tea];

  it('keeps the order they were added for "added", with completed tasks last', () => {
    expect(names(sortTasks(tasks, 'added'))).toEqual(['Milk', 'Eggs', 'Tea', 'Bread']);
  });

  it('puts the soonest due date first for "dueDate", with completed tasks last', () => {
    expect(names(sortTasks(tasks, 'dueDate'))).toEqual(['Tea', 'Eggs', 'Milk', 'Bread']);
  });

  it('puts High before Medium before Low for "priority", with completed tasks last', () => {
    expect(names(sortTasks(tasks, 'priority'))).toEqual(['Eggs', 'Tea', 'Milk', 'Bread']);
  });

  it('keeps tasks that tie in the order they were added', () => {
    const first = task('First', { priority: 'High' });
    const second = task('Second', { priority: 'High' });

    expect(names(sortTasks([first, second], 'priority'))).toEqual(['First', 'Second']);
  });

  it('returns a new array and leaves the original unchanged', () => {
    const original = [bread, milk];

    sortTasks(original, 'added');

    expect(names(original)).toEqual(['Bread', 'Milk']);
  });
});
