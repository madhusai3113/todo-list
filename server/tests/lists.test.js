import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { useTestDb } from './testDb.js';

const { models } = useTestDb();
let app;

function createList(name) {
  return request(app).post('/api/lists').send({ name });
}

// useTestDb empties the tables before every test, so no test can see
// another test's data.
beforeEach(() => {
  app = createApp({ models });
});

describe('POST /api/lists', () => {
  it('creates a list with a trimmed name and zero counts', async () => {
    const res = await createList('  Groceries  ');

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(Number),
      name: 'Groceries',
      taskCount: 0,
      incompleteCount: 0,
      isCompleted: false,
    });
  });

  it('ignores fields the client should not set', async () => {
    const res = await request(app)
      .post('/api/lists')
      .send({ name: 'Groceries', id: 'chosen-by-client', taskCount: 99 });

    expect(res.status).toBe(201);
    expect(res.body.id).not.toBe('chosen-by-client');
    expect(res.body.taskCount).toBe(0);
  });

  it('returns 400 with a field message when the name is empty', async () => {
    const res = await createList('   ');

    expect(res.status).toBe(400);
    expect(res.body.error).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Some fields are invalid',
      fields: { name: 'Name is required' },
    });
  });

  it('returns 409 when the name is already taken', async () => {
    await createList('Groceries');

    const res = await createList('Groceries');

    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({
      code: 'DUPLICATE_NAME',
      message: 'A list with this name already exists',
      fields: { name: 'A list with this name already exists' },
    });
  });

  it('treats a name that differs only by accents as a duplicate', async () => {
    await createList('Café');

    const res = await createList('cafe');

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_NAME');
  });

  it.each(['groceries', 'GROCERIES', '  Groceries  ', ' gRoCeRiEs'])(
    'treats %j as a duplicate of "Groceries"',
    async (name) => {
      await createList('Groceries');

      const res = await createList(name);

      expect(res.status).toBe(409);
    },
  );

  it('allows the name again once the list is deleted', async () => {
    const first = await createList('Groceries');
    await request(app).delete(`/api/lists/${first.body.id}`);

    const res = await createList('Groceries');

    expect(res.status).toBe(201);
  });
});

describe('GET /api/lists', () => {
  it('returns an empty array when there are no lists', async () => {
    const res = await request(app).get('/api/lists');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('returns every list in the order they were created', async () => {
    await createList('Groceries');
    await createList('Work');

    const res = await request(app).get('/api/lists');

    expect(res.status).toBe(200);
    expect(res.body.map((list) => list.name)).toEqual(['Groceries', 'Work']);
  });
});

describe('GET /api/lists/:listId', () => {
  it('returns one list with its counts', async () => {
    const created = await createList('Groceries');

    const res = await request(app).get(`/api/lists/${created.body.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual(created.body);
  });

  it('returns 404 for a list that does not exist', async () => {
    const res = await request(app).get('/api/lists/no-such-id');

    expect(res.status).toBe(404);
    expect(res.body.error).toEqual({ code: 'LIST_NOT_FOUND', message: 'List not found' });
  });

  // MySQL would read '1abc' as 1, so ids that aren't whole numbers must
  // never reach the database.
  it('returns 404 for an id that only starts with a real id', async () => {
    const created = await createList('Groceries');

    const res = await request(app).get(`/api/lists/${created.body.id}abc`);

    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/lists/:listId', () => {
  it('deletes the list and returns 204 with no body', async () => {
    const created = await createList('Groceries');

    const res = await request(app).delete(`/api/lists/${created.body.id}`);

    expect(res.status).toBe(204);
    expect(res.text).toBe('');

    const after = await request(app).get(`/api/lists/${created.body.id}`);
    expect(after.status).toBe(404);
  });

  it('returns 404 for a list that does not exist', async () => {
    const res = await request(app).delete('/api/lists/no-such-id');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('LIST_NOT_FOUND');
  });
});
