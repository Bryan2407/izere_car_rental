// ============================================================
// Custom Application Error Class
// ============================================================

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly errors?: string[];

  constructor(message: string, statusCode: number, errors?: string[]) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true; // Trusted, expected errors
    this.errors = errors;

    // Maintains proper stack trace in V8
    Error.captureStackTrace(this, this.constructor);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

// Convenience factories
export const notFound = (resource = 'Resource'): AppError =>
  new AppError(`${resource} not found`, 404);

export const unauthorized = (message = 'Unauthorized'): AppError =>
  new AppError(message, 401);

export const forbidden = (message = 'You do not have permission to perform this action'): AppError =>
  new AppError(message, 403);

export const badRequest = (message: string, errors?: string[]): AppError =>
  new AppError(message, 400, errors);

export const conflict = (message: string): AppError =>
  new AppError(message, 409);
