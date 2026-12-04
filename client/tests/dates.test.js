import { describe, it, expect, afterEach } from 'vitest';
import { formatDueDate, isOverdue } from '../src/utils/dates.js';

const originalTimezone = process.env.TZ;

afterEach(() => {
  process.env.TZ = originalTimezone;
});

// 5 December 2026, 10:00 in whatever timezone the test runs in.
const now = new Date(2026, 11, 5, 10, 0);

describe('isOverdue', () => {
  it('is true for an incomplete task due before today', () => {
    expect(isOverdue({ dueDate: '2026-12-04', completed: false }, now)).toBe(true);
  });

  it('is false for a task due today', () => {
    expect(isOverdue({ dueDate: '2026-12-05', completed: false }, now)).toBe(false);
  });

  it('is false for a task due in the future', () => {
    expect(isOverdue({ dueDate: '2026-12-06', completed: false }, now)).toBe(false);
  });

  it('is never true for a completed task', () => {
    expect(isOverdue({ dueDate: '2020-01-01', completed: true }, now)).toBe(false);
  });

  it('compares across months and years correctly', () => {
    expect(isOverdue({ dueDate: '2026-11-30', completed: false }, now)).toBe(true);
    expect(isOverdue({ dueDate: '2027-01-01', completed: false }, now)).toBe(false);
  });

  it("uses the user's local date, not the UTC date", () => {
    // 1:00am on 5 December in India is still 4 December in UTC.
    process.env.TZ = 'Asia/Kolkata';
    const earlyMorningInIndia = new Date(2026, 11, 5, 1, 0);
    expect(earlyMorningInIndia.toISOString().slice(0, 10)).toBe('2026-12-04');

    // A task due on the 5th is due today, not tomorrow, so it isn't overdue,
    // and a task due on the 4th is overdue.
    expect(isOverdue({ dueDate: '2026-12-05', completed: false }, earlyMorningInIndia)).toBe(false);
    expect(isOverdue({ dueDate: '2026-12-04', completed: false }, earlyMorningInIndia)).toBe(true);
  });
});

describe('formatDueDate', () => {
  it('formats the date in the given locale', () => {
    expect(formatDueDate('2026-01-23', 'en-GB')).toBe('23 Jan 2026');
    expect(formatDueDate('2026-01-23', 'en-US')).toBe('Jan 23, 2026');
  });

  it('shows the same day west of UTC, where midnight UTC is still the day before', () => {
    process.env.TZ = 'America/Los_Angeles';
    // The trap this avoids: parsing the string directly lands on 22 January here.
    expect(new Date('2026-01-23').getDate()).toBe(22);

    expect(formatDueDate('2026-01-23', 'en-GB')).toBe('23 Jan 2026');
  });
});
