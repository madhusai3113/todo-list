import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { useTestDb } from './testDb.js';

const { models } = useTestDb();
let app;
let listId;

const validTask = {
  name: 'Buy milk',
  description: 'Two litres, semi-skimmed',
  dueDate: '2026-12-31',
  priority: 'High',
};

async function createList(name) {
  const res = await request(app).post('/api/lists').send({ name });
  return res.body.id;
}

function createTask(overrides = {}, inList = listId) {
  return request(app)
    .post(`/api/lists/${inList}/tasks`)
    .send({ ...validTask, ...overrides });
}

function updateTask(taskId, changes) {
  return request(app).patch(`/api/lists/${listId}/tasks/${taskId}`).send(changes);
}

function getList() {
  return request(app).get(`/api/lists/${listId}`);
}

// Empty tables (from useTestDb) and one list for every test.
beforeEach(async () => {
  app = createApp({ models });
  listId = await createList('Groceries');
});

describe('POST /api/lists/:listId/tasks', () => {
  it('creates an incomplete task with trimmed values', async () => {
    const res = await createTask({ name: '  Buy milk  ' });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(Number),
      listId,
      ...validTask,
      completed: false,
    });
  });

  it('ignores fields the client should not set', async () => {
    const res = await createTask({ completed: true, id: 'chosen-by-client', listId: 'other' });

    expect(res.status).toBe(201);
    expect(res.body.completed).toBe(false);
    expect(res.body.id).not.toBe('chosen-by-client');
    expect(res.body.listId).toBe(listId);
  });

  it('returns 400 listing every missing field', async () => {
    const res = await request(app).post(`/api/lists/${listId}/tasks`).send({});

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.fields)).toEqual([
      'name',
      'description',
      'dueDate',
      'priority',
    ]);
  });

  it.each(['2026-02-30', '2026-13-01'])('returns 400 for the impossible date %s', async (dueDate) => {
    const res = await createTask({ dueDate });

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toEqual({ dueDate: 'Due date is not a real calendar date' });
  });

  it('returns 409 for a duplicate name in the same list, ignoring case', async () => {
    await createTask({ name: 'Buy milk' });

    const res = await createTask({ name: 'BUY MILK' });

    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({
      code: 'DUPLICATE_NAME',
      message: 'A task with this name already exists in this list',
      fields: { name: 'A task with this name already exists in this list' },
    });
  });

  it('allows the same task name in a different list', async () => {
    const otherListId = await createList('Work');
    await createTask({ name: 'Buy milk' });

    const res = await createTask({ name: 'Buy milk' }, otherListId);

    expect(res.status).toBe(201);
  });

  it('returns 404 when the list does not exist', async () => {
    const res = await createTask({}, 'no-such-list');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('LIST_NOT_FOUND');
  });
});

describe('GET /api/lists/:listId/tasks', () => {
  it('returns an empty array for a new list', async () => {
    const res = await request(app).get(`/api/lists/${listId}/tasks`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('returns only the tasks in that list', async () => {
    const otherListId = await createList('Work');
    await createTask({ name: 'Buy milk' });
    await createTask({ name: 'Buy bread' });
    await createTask({ name: 'Write report' }, otherListId);

    const res = await request(app).get(`/api/lists/${listId}/tasks`);

    expect(res.body.map((task) => task.name)).toEqual(['Buy milk', 'Buy bread']);
  });

  it('returns 404 when the list does not exist', async () => {
    const res = await request(app).get('/api/lists/no-such-list/tasks');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('LIST_NOT_FOUND');
  });
});

describe('PATCH /api/lists/:listId/tasks/:taskId', () => {
  it('updates only the fields that were sent', async () => {
    const task = (await createTask()).body;

    const res = await updateTask(task.id, { description: 'Oat milk instead', priority: 'Low' });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      name: 'Buy milk',
      description: 'Oat milk instead',
      priority: 'Low',
      dueDate: '2026-12-31',
    });
  });

  it('allows saving a task with its own unchanged name', async () => {
    const task = (await createTask({ name: 'Buy milk' })).body;

    const res = await updateTask(task.id, { name: 'Buy milk', priority: 'Low' });

    expect(res.status).toBe(200);
  });

  it('allows changing only the capitalisation of its own name', async () => {
    const task = (await createTask({ name: 'Buy milk' })).body;

    const res = await updateTask(task.id, { name: 'Buy Milk' });

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Buy Milk');
  });

  it("returns 409 when renaming to another task's name", async () => {
    await createTask({ name: 'Buy milk' });
    const bread = (await createTask({ name: 'Buy bread' })).body;

    const res = await updateTask(bread.id, { name: 'buy milk' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_NAME');
  });

  it('returns 400 for an invalid change', async () => {
    const task = (await createTask()).body;

    const res = await updateTask(task.id, { dueDate: '2026-02-30' });

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toEqual({ dueDate: 'Due date is not a real calendar date' });
  });

  it('returns 400 when there is nothing to update', async () => {
    const task = (await createTask()).body;

    const res = await updateTask(task.id, {});

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('No fields to update');
  });

  describe('completing a task', () => {
    it('marks a task complete', async () => {
      const task = (await createTask()).body;

      const res = await updateTask(task.id, { completed: true });

      expect(res.status).toBe(200);
      expect(res.body.completed).toBe(true);
    });

    it('returns 409 when editing a completed task', async () => {
      const task = (await createTask()).body;
      await updateTask(task.id, { completed: true });

      const res = await updateTask(task.id, { name: 'Buy oat milk' });

      expect(res.status).toBe(409);
      expect(res.body.error).toEqual({
        code: 'TASK_COMPLETED',
        message: 'A completed task cannot be edited. Mark it incomplete first.',
      });
    });

    it('returns 409 when one request un-completes and edits together', async () => {
      const task = (await createTask()).body;
      await updateTask(task.id, { completed: true });

      const res = await updateTask(task.id, { completed: false, name: 'Buy oat milk' });

      expect(res.status).toBe(409);
      const after = await request(app).get(`/api/lists/${listId}/tasks`);
      expect(after.body[0]).toMatchObject({ name: 'Buy milk', completed: true });
    });

    it('can be marked incomplete, and is then editable again', async () => {
      const task = (await createTask()).body;
      await updateTask(task.id, { completed: true });

      const reopened = await updateTask(task.id, { completed: false });
      const edited = await updateTask(task.id, { name: 'Buy oat milk' });

      expect(reopened.status).toBe(200);
      expect(reopened.body.completed).toBe(false);
      expect(edited.status).toBe(200);
      expect(edited.body.name).toBe('Buy oat milk');
    });

    // Runs `change` between the edit's read and write, like a second request.
    function changeTaskAfterItIsRead(change) {
      const findOne = models.Task.findOne.bind(models.Task);
      return vi.spyOn(models.Task, 'findOne').mockImplementationOnce(async (options) => {
        const found = await findOne(options);
        await change();
        return found;
      });
    }

    it('returns 409 when the task is completed between the read and the write', async () => {
      const task = (await createTask()).body;
      const spy = changeTaskAfterItIsRead(() =>
        models.Task.update({ completed: true }, { where: { id: task.id } }),
      );

      const res = await updateTask(task.id, { name: 'Buy oat milk' });
      spy.mockRestore();

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('TASK_COMPLETED');
      const after = await request(app).get(`/api/lists/${listId}/tasks`);
      expect(after.body[0]).toMatchObject({ name: 'Buy milk', completed: true });
    });

    it('returns 404 when the task is deleted between the read and the write', async () => {
      const task = (await createTask()).body;
      const spy = changeTaskAfterItIsRead(() => models.Task.destroy({ where: { id: task.id } }));

      const res = await updateTask(task.id, { name: 'Buy oat milk' });
      spy.mockRestore();

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('TASK_NOT_FOUND');
    });
  });

  it('returns 404 for a task that does not exist', async () => {
    const res = await updateTask('no-such-task', { completed: true });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('TASK_NOT_FOUND');
  });

  it('returns 404 when the task belongs to a different list', async () => {
    const otherListId = await createList('Work');
    const otherTask = (await createTask({ name: 'Write report' }, otherListId)).body;

    const res = await updateTask(otherTask.id, { completed: true });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('TASK_NOT_FOUND');
  });
});

describe('DELETE /api/lists/:listId/tasks/:taskId', () => {
  it('deletes the task and returns 204', async () => {
    const task = (await createTask()).body;

    const res = await request(app).delete(`/api/lists/${listId}/tasks/${task.id}`);

    expect(res.status).toBe(204);
    const after = await request(app).get(`/api/lists/${listId}/tasks`);
    expect(after.body).toEqual([]);
  });

  it('returns 404 for a task that does not exist', async () => {
    const res = await request(app).delete(`/api/lists/${listId}/tasks/no-such-task`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('TASK_NOT_FOUND');
  });
});

describe('list counts and completion', () => {
  it('counts incomplete tasks and is not completed while any remain', async () => {
    const milk = (await createTask({ name: 'Buy milk' })).body;
    await createTask({ name: 'Buy bread' });
    await updateTask(milk.id, { completed: true });

    const res = await getList();

    expect(res.body).toMatchObject({ taskCount: 2, incompleteCount: 1, isCompleted: false });
  });

  it('is completed once every task is complete', async () => {
    const milk = (await createTask({ name: 'Buy milk' })).body;
    const bread = (await createTask({ name: 'Buy bread' })).body;
    await updateTask(milk.id, { completed: true });
    await updateTask(bread.id, { completed: true });

    const res = await getList();

    expect(res.body).toMatchObject({ taskCount: 2, incompleteCount: 0, isCompleted: true });
  });

  it('is not completed again after a new task is added', async () => {
    const milk = (await createTask({ name: 'Buy milk' })).body;
    await updateTask(milk.id, { completed: true });
    await createTask({ name: 'Buy bread' });

    const res = await getList();

    expect(res.body).toMatchObject({ incompleteCount: 1, isCompleted: false });
  });
});

describe('deleting a list', () => {
  it("also deletes that list's tasks, and no others", async () => {
    const otherListId = await createList('Work');
    await createTask({ name: 'Buy milk' });
    await createTask({ name: 'Buy bread' });
    await createTask({ name: 'Write report' }, otherListId);

    await request(app).delete(`/api/lists/${listId}`);

    expect(await models.Task.count({ where: { listId } })).toBe(0);
    expect(await models.Task.count({ where: { listId: otherListId } })).toBe(1);
  });
});
