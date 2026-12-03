import { Router } from 'express';
import { validateNewTask, validateTaskUpdate } from '../validation/validators.js';

// Mounted at /api/lists/:listId/tasks. mergeParams lets these routes
// read :listId from the mount path.
export function createTasksRouter(service) {
  const router = Router({ mergeParams: true });

  router.get('/', (req, res) => {
    res.json(service.getTasks(req.params.listId));
  });

  router.post('/', (req, res) => {
    const input = validateNewTask(req.body);
    res.status(201).json(service.createTask(req.params.listId, input));
  });

  router.patch('/:taskId', (req, res) => {
    const changes = validateTaskUpdate(req.body);
    res.json(service.updateTask(req.params.listId, req.params.taskId, changes));
  });

  router.delete('/:taskId', (req, res) => {
    service.deleteTask(req.params.listId, req.params.taskId);
    res.status(204).end();
  });

  return router;
}
