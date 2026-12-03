import { describe, it, expect } from 'vitest';
import { AppError } from '../src/middleware/errorHandler.js';
import {
  isRealDate,
  validateListInput,
  validateNewTask,
  validateTaskUpdate,
} from '../src/validation/validators.js';

// Runs a validator that is expected to fail and returns the AppError it threw.
function errorFrom(validate, body) {
  try {
    validate(body);
  } catch (err) {
    return err;
  }
  throw new Error('Expected the validator to throw');
}

const validTask = {
  name: 'Buy milk',
  description: 'Two litres, semi-skimmed',
  dueDate: '2026-12-31',
  priority: 'High',
};

describe('isRealDate', () => {
  it.each(['2026-12-31', '2026-01-01', '2028-02-29', '2026-04-30'])(
    'accepts the real date %s',
    (date) => {
      expect(isRealDate(date)).toBe(true);
    },
  );

  it.each([
    ['2026-02-30', 'February has no 30th'],
    ['2026-13-01', 'there is no month 13'],
    ['2026-00-10', 'there is no month 0'],
    ['2026-04-31', 'April has 30 days'],
    ['2025-02-29', '2025 is not a leap year'],
    ['2026-12-00', 'there is no day 0'],
  ])('rejects %s because %s', (date) => {
    expect(isRealDate(date)).toBe(false);
  });

  it.each(['2026/12/31', '2026-1-5', '26-12-31', '31-12-2026', '2026-12-31T00:00', ''])(
    'rejects %s because it is not YYYY-MM-DD',
    (date) => {
      expect(isRealDate(date)).toBe(false);
    },
  );
});

describe('validateListInput', () => {
  it('returns the trimmed name', () => {
    expect(validateListInput({ name: '  Groceries  ' })).toEqual({ name: 'Groceries' });
  });

  it('drops unknown fields', () => {
    expect(validateListInput({ name: 'Groceries', id: 'x', extra: true })).toEqual({
      name: 'Groceries',
    });
  });

  it('throws a 400 VALIDATION_ERROR with a message for the field', () => {
    const err = errorFrom(validateListInput, {});

    expect(err).toBeInstanceOf(AppError);
    expect(err.status).toBe(400);
    expect(err.code).toBe('VALIDATION_ERROR');
    expect(err.fields).toEqual({ name: 'Name is required' });
  });

  it.each([
    [undefined, 'Name is required'],
    ['', 'Name is required'],
    ['   ', 'Name is required'],
    [42, 'Name must be text'],
    ['a'.repeat(101), 'Name must be 100 characters or fewer'],
  ])('rejects the name %j', (name, message) => {
    expect(errorFrom(validateListInput, { name }).fields).toEqual({ name: message });
  });

  it('accepts a name of exactly 100 characters', () => {
    const name = 'a'.repeat(100);
    expect(validateListInput({ name })).toEqual({ name });
  });

  it('treats a missing body as empty', () => {
    expect(errorFrom(validateListInput, undefined).fields).toEqual({
      name: 'Name is required',
    });
  });

  it('rejects a body that is not an object', () => {
    const err = errorFrom(validateListInput, ['Groceries']);

    expect(err.status).toBe(400);
    expect(err.message).toBe('Request body must be a JSON object');
  });
});

describe('validateNewTask', () => {
  it('returns trimmed values and drops unknown fields', () => {
    const result = validateNewTask({
      ...validTask,
      name: '  Buy milk ',
      description: ' Two litres, semi-skimmed  ',
      completed: true,
      id: 'made-up',
    });

    expect(result).toEqual(validTask);
  });

  it('reports every missing field at once', () => {
    expect(errorFrom(validateNewTask, {}).fields).toEqual({
      name: 'Name is required',
      description: 'Description is required',
      dueDate: 'Due date is required',
      priority: 'Priority is required',
    });
  });

  it('accepts a 500 character description and rejects 501', () => {
    expect(validateNewTask({ ...validTask, description: 'a'.repeat(500) }).description).toHaveLength(
      500,
    );
    expect(
      errorFrom(validateNewTask, { ...validTask, description: 'a'.repeat(501) }).fields,
    ).toEqual({ description: 'Description must be 500 characters or fewer' });
  });

  it.each(['High', 'Medium', 'Low'])('accepts the priority %s', (priority) => {
    expect(validateNewTask({ ...validTask, priority }).priority).toBe(priority);
  });

  it.each(['high', 'URGENT', 'Med', 1])('rejects the priority %j', (priority) => {
    expect(errorFrom(validateNewTask, { ...validTask, priority }).fields).toEqual({
      priority: 'Priority must be High, Medium or Low',
    });
  });

  it.each(['2026/12/31', '31-12-2026', 20261231])('rejects the badly formatted date %j', (dueDate) => {
    expect(errorFrom(validateNewTask, { ...validTask, dueDate }).fields).toEqual({
      dueDate: 'Due date must be in YYYY-MM-DD format',
    });
  });

  it.each(['2026-02-30', '2026-13-01', '2025-02-29'])('rejects the impossible date %s', (dueDate) => {
    expect(errorFrom(validateNewTask, { ...validTask, dueDate }).fields).toEqual({
      dueDate: 'Due date is not a real calendar date',
    });
  });

  it('accepts a past due date, because a task can be overdue', () => {
    expect(validateNewTask({ ...validTask, dueDate: '2020-01-15' }).dueDate).toBe('2020-01-15');
  });
});

describe('validateTaskUpdate', () => {
  it('checks and returns only the fields that were sent', () => {
    expect(validateTaskUpdate({ name: ' Buy oat milk ' })).toEqual({ name: 'Buy oat milk' });
  });

  it('accepts completed on its own', () => {
    expect(validateTaskUpdate({ completed: true })).toEqual({ completed: true });
    expect(validateTaskUpdate({ completed: false })).toEqual({ completed: false });
  });

  // 'true' matters: without strict(), Joi would quietly turn it into true.
  it.each(['yes', 'true', 1])('rejects completed when it is %j', (completed) => {
    expect(errorFrom(validateTaskUpdate, { completed }).fields).toEqual({
      completed: 'Completed must be true or false',
    });
  });

  it('still applies the full rules to a field that was sent', () => {
    expect(errorFrom(validateTaskUpdate, { name: '  ', dueDate: '2026-02-30' }).fields).toEqual({
      name: 'Name is required',
      dueDate: 'Due date is not a real calendar date',
    });
  });

  it.each([{}, { id: 'x', listId: 'y' }])('rejects an update with nothing to change: %j', (body) => {
    const err = errorFrom(validateTaskUpdate, body);

    expect(err.status).toBe(400);
    expect(err.message).toBe('No fields to update');
  });
});
