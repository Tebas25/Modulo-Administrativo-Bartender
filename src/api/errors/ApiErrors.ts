export type ToastSeverity = 'success' | 'warning' | 'error';

export class ApiError extends Error {
  readonly severity: ToastSeverity;
  readonly statusCode?: number;

  constructor(
    message: string,
    severity: ToastSeverity = 'error',
    statusCode?: number,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'ApiError';
    this.severity = severity;
    this.statusCode = statusCode;
  }
}
