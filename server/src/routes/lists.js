import { Router } from 'express';
import { validateListInput } from '../validation/validators.js';


export function createListsRouter(service) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json(service.getLists());
  });

  router.post('/', (req, res) => {
    const input = validateListInput(req.body);
    res.status(201).json(service.createList(input));
  });

  router.get('/:listId', (req, res) => {
    res.json(service.getList(req.params.listId));
  });

  router.delete('/:listId', (req, res) => {
    service.deleteList(req.params.listId);
    res.status(204).end();
  });

  return router;
}
