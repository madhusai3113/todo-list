// An error we expect and want to show to the client, such as a
// validation failure (400), a missing resource (404) or a conflict (409).
// Validators and the service throw it; only middleware/errorHandler.js
// turns it into an HTTP response.
export class AppError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}
