import { Router } from 'express';
import { validateNewTask, validateTaskUpdate } from '../validation/validators.js';

// Mounted at /api/lists/:listId/tasks. mergeParams lets these routes
// read :listId from the mount path.
export function createTasksRouter(service) {
  const router = Router({ mergeParams: true });

  router.get('/', async (req, res) => {
    res.json(await service.getTasks(req.params.listId));
  });

  router.post('/', async (req, res) => {
    const input = validateNewTask(req.body);
    res.status(201).json(await service.createTask(req.params.listId, input));
  });

  router.patch('/:taskId', async (req, res) => {
    const changes = validateTaskUpdate(req.body);
    res.json(await service.updateTask(req.params.listId, req.params.taskId, changes));
  });

  router.delete('/:taskId', async (req, res) => {
    await service.deleteTask(req.params.listId, req.params.taskId);
    res.status(204).end();
  });

  return router;
}
