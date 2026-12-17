import { useCallback, useEffect, useState } from 'react';

interface UseRemoteDataOptions<T> {
  requestKey: string;
  enabled: boolean;
  fetcher: (signal: AbortSignal) => Promise<T>;
  fallbackError: string;
}

interface Success<T> {
  requestKey: string;
  token: number;
  data: T;
}

interface Failure {
  requestKey: string;
  token: number;
  message: string;
}

export function useRemoteData<T>({
  requestKey,
  enabled,
  fetcher,
  fallbackError,
}: UseRemoteDataOptions<T>) {
  const [token, setToken] = useState(0);
  const [success, setSuccess] = useState<Success<T> | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();

    const load = async () => {
      try {
        const data = await fetcher(controller.signal);
        if (controller.signal.aborted) return;
        setSuccess({ requestKey, token, data });
      } catch (err) {
        if (controller.signal.aborted) return;
        setFailure({
          requestKey,
          token,
          message: err instanceof Error ? err.message : fallbackError,
        });
      }
    };

    load();
    return () => controller.abort();
  }, [enabled, requestKey, token, fetcher, fallbackError]);

  const refresh = useCallback(() => setToken((t) => t + 1), []);

  const successForKey = success?.requestKey === requestKey ? success : null;
  const failureForKey = failure?.requestKey === requestKey ? failure : null;
  const successToken = successForKey?.token ?? -1;
  const failureToken = failureForKey?.token ?? -1;

  const latestFailed = failureToken > successToken;
  const settledToken = Math.max(successToken, failureToken);

  const data = !enabled
    ? null
    : successForKey
      ? successForKey.data
      : failureForKey
        ? null
        : (success?.data ?? null);

  const isFetching = enabled && settledToken !== token;

  return {
    data,
    error: enabled && latestFailed ? (failureForKey?.message ?? null) : null,
    isFetching,
    isLoading: isFetching && data === null,
    refresh,
  };
}
