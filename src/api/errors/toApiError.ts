// src/api/errors/toApiError.ts
import { isAxiosError } from 'axios';
import { ApiError, type ToastSeverity } from './ApiErrors';

interface BackendErrorBody {
  detail?: {
    status?: ToastSeverity;
    message?: string;
  };
}

export const toApiError = (
  error: unknown,
  unavailableMessage: string,
): ApiError => {
  if (isAxiosError<BackendErrorBody>(error)) {
    const statusCode = error.response?.status;
    const detail = error.response?.data?.detail;

    if (statusCode && statusCode < 500 && typeof detail?.message === 'string') {
      return new ApiError(
        detail.message,
        detail.status ?? 'error',
        statusCode,
        { cause: error },
      );
    }

    return new ApiError(unavailableMessage, 'error', statusCode, {
      cause: error,
    });
  }

  return new ApiError(unavailableMessage, 'error', undefined, { cause: error });
};
