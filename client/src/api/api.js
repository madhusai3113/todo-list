// One function per API endpoint. Every request goes through request(),
// so success and failure are handled the same way everywhere.

// Carries the server's error details to the page, so a form can show
// error.fields.name next to the name input.
export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

// Shown when a request fails without a message from our API. The user can't
// fix the server, so these say only what they can do: try again.
const CONNECTION_MESSAGE = 'Please try again in a moment.';
const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

// A proxy answers with one of these when the API behind it is down or too slow.
const UNREACHABLE_STATUSES = [502, 503, 504];

async function request(method, path, body) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // fetch only throws when the request never reached a server.
    throw new ApiError(0, 'NETWORK_ERROR', CONNECTION_MESSAGE);
  }

  if (response.status === 204) {
    return null;
  }

  // An error from something other than our API (a proxy, say) may not be JSON.
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = data?.error;

    // Our API always sends { error }, and its messages are written for the user.
    if (error) {
      throw new ApiError(response.status, error.code, error.message, error.fields);
    }

    if (UNREACHABLE_STATUSES.includes(response.status)) {
      throw new ApiError(response.status, 'NETWORK_ERROR', CONNECTION_MESSAGE);
    }
    throw new ApiError(response.status, 'UNKNOWN_ERROR', GENERIC_MESSAGE);
  }

  return data;
}

// IDs come from the URL, so they are encoded before going into a path.
const listPath = (listId) => `/lists/${encodeURIComponent(listId)}`;
const taskPath = (listId, taskId) => `${listPath(listId)}/tasks/${encodeURIComponent(taskId)}`;

export const getLists = () => request('GET', '/lists');
export const getList = (listId) => request('GET', listPath(listId));
export const createList = (name) => request('POST', '/lists', { name });
export const deleteList = (listId) => request('DELETE', listPath(listId));

export const getTasks = (listId) => request('GET', `${listPath(listId)}/tasks`);
export const createTask = (listId, task) => request('POST', `${listPath(listId)}/tasks`, task);
export const updateTask = (listId, taskId, changes) =>
  request('PATCH', taskPath(listId, taskId), changes);
export const deleteTask = (listId, taskId) => request('DELETE', taskPath(listId, taskId));
