import { describe, it, expect, vi, afterEach } from 'vitest';
import { ApiError, createList, deleteList, getLists, updateTask } from '../src/api/api.js';

// Replaces the browser's fetch with one that returns the given response.
function mockFetch(status, body) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('api', () => {
  it('returns the JSON body on success', async () => {
    mockFetch(200, [{ id: '1', name: 'Groceries' }]);

    await expect(getLists()).resolves.toEqual([{ id: '1', name: 'Groceries' }]);
  });

  it('sends JSON with the right method, path and header', async () => {
    const fetchMock = mockFetch(201, { id: '1', name: 'Groceries' });

    await createList('Groceries');

    expect(fetchMock).toHaveBeenCalledWith('/api/lists', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Groceries' }),
    });
  });

  it('encodes IDs before putting them in the path', async () => {
    const fetchMock = mockFetch(200, {});

    await updateTask('list/1', 'task 2', { completed: true });

    expect(fetchMock.mock.calls[0][0]).toBe('/api/lists/list%2F1/tasks/task%202');
  });

  it('returns null for 204 No Content', async () => {
    mockFetch(204);

    await expect(deleteList('1')).resolves.toBeNull();
  });

  it('throws an ApiError carrying the server error details', async () => {
    mockFetch(409, {
      error: {
        code: 'DUPLICATE_NAME',
        message: 'A list with this name already exists',
        fields: { name: 'A list with this name already exists' },
      },
    });

    const error = await createList('Groceries').catch((err) => err);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 409,
      code: 'DUPLICATE_NAME',
      message: 'A list with this name already exists',
      fields: { name: 'A list with this name already exists' },
    });
  });

  it('throws a generic ApiError when an error response is not from our API', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('Oops', { status: 500 })));

    const error = await getLists().catch((err) => err);

    expect(error).toMatchObject({
      status: 500,
      code: 'UNKNOWN_ERROR',
      message: 'Something went wrong. Please try again.',
    });
  });

  // The dev proxy answers 502 when the API behind it is down.
  it.each([502, 503, 504])('treats a %i from a proxy as a connection problem', async (status) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status })));

    const error = await getLists().catch((err) => err);

    expect(error).toMatchObject({
      status,
      code: 'NETWORK_ERROR',
      message: 'Please try again in a moment.',
    });
  });

  it('throws a NETWORK_ERROR when the server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const error = await getLists().catch((err) => err);

    expect(error).toMatchObject({
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Please try again in a moment.',
    });
  });
});
