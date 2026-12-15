// An error with an HTTP status. Throw it from a route and the error handler
// turns it into a JSON response with that status and message.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
