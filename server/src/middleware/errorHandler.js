// An error we expect and want to show to the client, such as a
// validation failure (400), a missing resource (404) or a conflict (409).
export class AppError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

// Runs when no route matched the request.
export function notFoundHandler(req, res, next) {
  next(new AppError(404, 'NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`));
}

// Turns every error into one response shape:
// { error: { code, message, fields? } }
// Express treats a middleware with four arguments as an error handler,
// so _next must stay even though it is not called.
export function errorHandler(err, req, res, _next) {
  const { status, code, message, fields } = toAppError(err);

  if (status >= 500) {
    console.error(err);
  }

  res.status(status).json({
    error: { code, message, ...(fields && { fields }) },
  });
}

function toAppError(err) {
  if (err instanceof AppError) {
    return err;
  }

  // Thrown by express.json() when the request body is not valid JSON.
  if (err.type === 'entity.parse.failed') {
    return new AppError(400, 'INVALID_JSON', 'Request body is not valid JSON');
  }

  // Anything else is a bug. Hide the details from the client.
  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong');
}
