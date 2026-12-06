import { fn, col, UniqueConstraintError } from 'sequelize';
import { AppError } from '../errors/AppError.js';

const LIST_NAME_TAKEN = 'A list with this name already exists';
const TASK_NAME_TAKEN = 'A task with this name already exists in this list';

// Business rules for lists and tasks. Input is already validated by validators.js.
export function createTodoService(models) {
  const List = models.List;
  const Task = models.Task;

  // Lists with their task counts in one query. completed is 1 or 0, so its
  // SUM is the number of completed tasks.
  async function findListsWithCounts(where) {
    const rows = await List.findAll({
      where: where,
      attributes: [
        'id',
        'name',
        [fn('COUNT', col('tasks.id')), 'taskCount'],
        [fn('SUM', col('tasks.completed')), 'completedCount'],
      ],
      include: [{ association: 'tasks', attributes: [] }],
      group: ['List.id'],
      order: [['id', 'ASC']],
      raw: true,
    });

    return rows.map((row) => toListResponse(row));
  }

  async function findList(listId) {
    const id = toId(listId);
    if (!id) {
      throw listNotFound();
    }

    const list = await List.findByPk(id);
    if (!list) {
      throw listNotFound();
    }

    return list;
  }

  // The task must belong to this list, so it can't be changed through another list's URL.
  async function findTask(listId, taskId) {
    const list = await findList(listId);

    const id = toId(taskId);
    if (!id) {
      throw taskNotFound();
    }

    const task = await Task.findOne({ where: { id: id, listId: list.id } });
    if (!task) {
      throw taskNotFound();
    }

    return task;
  }

  return {
    async getLists() {
      return findListsWithCounts({});
    },

    async getList(listId) {
      const id = toId(listId);
      if (!id) {
        throw listNotFound();
      }

      const lists = await findListsWithCounts({ id: id });
      if (lists.length === 0) {
        throw listNotFound();
      }

      return lists[0];
    },

    async createList(input) {
      try {
        const list = await List.create({ name: input.name });
        return toListResponse({ id: list.id, name: list.name, taskCount: 0, completedCount: 0 });
      } catch (err) {
        throw toDuplicateNameError(err, LIST_NAME_TAKEN);
      }
    },

    // The foreign key's ON DELETE CASCADE deletes the list's tasks.
    async deleteList(listId) {
      const list = await findList(listId);
      await list.destroy();
    },

    async getTasks(listId) {
      const list = await findList(listId);
      const tasks = await Task.findAll({
        where: { listId: list.id },
        order: [['id', 'ASC']],
      });

      return tasks.map((task) => toTaskResponse(task));
    },

    async createTask(listId, input) {
      const list = await findList(listId);

      try {
        const task = await Task.create({
          listId: list.id,
          name: input.name,
          description: input.description,
          dueDate: input.dueDate,
          priority: input.priority,
        });
        return toTaskResponse(task);
      } catch (err) {
        throw toDuplicateNameError(err, TASK_NAME_TAKEN);
      }
    },

    // A completed task is read-only: it can only be marked incomplete again.
    async updateTask(listId, taskId, changes) {
      const task = await findTask(listId, taskId);

      // Ticking is always allowed. Any other change is only saved if the task is
      // still incomplete, and MySQL checks that in the same step as the save.
      const isOnlyTicking = Object.keys(changes).every((field) => field === 'completed');
      const where = isOnlyTicking ? { id: task.id } : { id: task.id, completed: false };

      let savedCount;
      try {
        [savedCount] = await Task.update(changes, { where: where });
      } catch (err) {
        throw toDuplicateNameError(err, TASK_NAME_TAKEN);
      }

      // Read it back to send it. findTask gives a 404 if it was deleted meanwhile.
      const updatedTask = await findTask(listId, taskId);
      if (savedCount === 0) {
        throw new AppError(
          409,
          'TASK_COMPLETED',
          'A completed task cannot be edited. Mark it incomplete first.',
        );
      }

      return toTaskResponse(updatedTask);
    },

    async deleteTask(listId, taskId) {
      const task = await findTask(listId, taskId);
      await task.destroy();
    },
  };
}

// Ids must be positive whole numbers; anything else is not found.
// (MySQL would otherwise read '1abc' as 1.)
function toId(value) {
  const isWholeNumber = /^[1-9][0-9]{0,9}$/.test(value);
  if (!isWholeNumber) {
    return null;
  }
  return Number(value);
}

// A unique-key clash becomes a 409; any other error is returned unchanged.
function toDuplicateNameError(err, message) {
  if (err instanceof UniqueConstraintError) {
    return new AppError(409, 'DUPLICATE_NAME', message, { name: message });
  }
  return err;
}

function listNotFound() {
  return new AppError(404, 'LIST_NOT_FOUND', 'List not found');
}

function taskNotFound() {
  return new AppError(404, 'TASK_NOT_FOUND', 'Task not found');
}
// MySQL returns SUM() as a string, or null for an empty list; Number() handles
// both. An empty list is not completed.
function toListResponse(row) {
  const taskCount = Number(row.taskCount);
  const completedCount = Number(row.completedCount);
  const incompleteCount = taskCount - completedCount;

  return {
    id: row.id,
    name: row.name,
    taskCount: taskCount,
    incompleteCount: incompleteCount,
    isCompleted: taskCount > 0 && incompleteCount === 0,
  };
}

function toTaskResponse(task) {
  return {
    id: task.id,
    listId: task.listId,
    name: task.name,
    description: task.description,
    dueDate: task.dueDate,
    priority: task.priority,
    completed: task.completed,
  };
}
