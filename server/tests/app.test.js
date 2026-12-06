import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { useTestDb } from './testDb.js';

const { models } = useTestDb();

function newApp() {
  return createApp({ models });
}

describe('app', () => {
  it('returns 404 in the error shape for an unknown route', async () => {
    const res = await request(newApp()).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Route GET /api/does-not-exist not found' },
    });
  });

  it('returns 400 INVALID_JSON for a malformed JSON body', async () => {
    const res = await request(newApp())
      .post('/api/lists')
      .set('Content-Type', 'application/json')
      .send('{"name": ');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON' },
    });
  });

  it('returns 413 PAYLOAD_TOO_LARGE for a body over the 100kb limit', async () => {
    const res = await request(newApp())
      .post('/api/lists')
      .send({ name: 'x'.repeat(200 * 1024) });

    expect(res.status).toBe(413);
    expect(res.body).toEqual({
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large' },
    });
  });
});
