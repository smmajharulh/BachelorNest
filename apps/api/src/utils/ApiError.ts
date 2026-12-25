/** Throw this anywhere in a controller/service to return a clean HTTP error. */
export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly code?: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }

  static badRequest(message = "Bad request", details?: unknown) {
    return new ApiError(400, message, "BAD_REQUEST", details);
  }
  static unauthorized(message = "Please log in to continue") {
    return new ApiError(401, message, "UNAUTHORIZED");
  }
  static forbidden(message = "You are not allowed to do this") {
    return new ApiError(403, message, "FORBIDDEN");
  }
  static notFound(message = "Not found") {
    return new ApiError(404, message, "NOT_FOUND");
  }
  static conflict(message = "Already exists") {
    return new ApiError(409, message, "CONFLICT");
  }
  static tooMany(message = "Too many requests, please try again later") {
    return new ApiError(429, message, "TOO_MANY_REQUESTS");
  }
  static serviceUnavailable(message = "We could not send the SMS right now. Please try again in a minute.") {
    return new ApiError(503, message, "SERVICE_UNAVAILABLE");
  }
}
