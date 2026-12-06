import { Router } from 'express';
import { validateListInput } from '../validation/validators.js';

export function createListsRouter(service) {
  const router = Router();

  router.get('/', async (req, res) => {
    res.json(await service.getLists());
  });

  router.post('/', async (req, res) => {
    const input = validateListInput(req.body);
    res.status(201).json(await service.createList(input));
  });

  router.get('/:listId', async (req, res) => {
    res.json(await service.getList(req.params.listId));
  });

  router.delete('/:listId', async (req, res) => {
    await service.deleteList(req.params.listId);
    res.status(204).end();
  });

  return router;
}
