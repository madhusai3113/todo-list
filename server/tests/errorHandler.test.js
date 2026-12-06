import { describe, it, expect, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import { AppError } from '../src/errors/AppError.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

// A tiny app with one route that throws whatever error the test gives it.
function appThatThrows(error) {
  const app = express();
  app.get('/boom', async () => {
    throw error;
  });
  app.use(errorHandler);
  return app;
}

describe('errorHandler', () => {
  it('sends an AppError with its status, code, message and fields', async () => {
    const error = new AppError(400, 'VALIDATION_ERROR', 'Invalid input', {
      name: 'Name is required',
    });

    const res = await request(appThatThrows(error)).get('/boom');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid input',
        fields: { name: 'Name is required' },
      },
    });
  });

  it('leaves out fields when the AppError has none', async () => {
    const error = new AppError(409, 'DUPLICATE_NAME', 'Name already taken');

    const res = await request(appThatThrows(error)).get('/boom');

    expect(res.status).toBe(409);
    expect(res.body.error).not.toHaveProperty('fields');
  });

  it('hides unexpected errors behind a generic 500', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await request(appThatThrows(new Error('database exploded'))).get('/boom');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' },
    });
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
