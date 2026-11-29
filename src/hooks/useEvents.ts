import { useCallback, useEffect, useState } from 'react';
import { getEvents } from '../api/events.request';
import { EVENTS_ERROR_MESSAGES } from '../constants/endpoints.constants';
import type { EventDto, EventType } from '../types/events.dto';

export interface EventFilters {
  cobotId: string;
  dateFrom: string;
  dateTo: string;
  types: EventType[];
}

interface UseEventsOptions {
  enabled?: boolean;
  autoRefreshMs?: number;
}

interface LoadResult {
  filtersKey: string;
  token: number;
  events: EventDto[];
  error: string | null;
}

const NO_EVENTS: EventDto[] = [];

export const useEvents = (
  { cobotId, dateFrom, dateTo, types }: EventFilters,
  { enabled = true, autoRefreshMs = 0 }: UseEventsOptions = {},
) => {
  const typesKey = types.join(',');
  const filtersKey = [cobotId, dateFrom, dateTo, typesKey].join('|');
  const active = enabled && cobotId !== '';

  const [token, setToken] = useState(0);
  const [result, setResult] = useState<LoadResult | null>(null);

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();

    const load = async () => {
      try {
        const events = await getEvents(
          {
            cobotId,
            dateFrom,
            dateTo,
            types: typesKey === '' ? [] : (typesKey.split(',') as EventType[]),
          },
          controller.signal,
        );
        setResult({ filtersKey, token, events, error: null });
      } catch (err) {
        if (controller.signal.aborted) return;
        const error =
          err instanceof Error
            ? err.message
            : EVENTS_ERROR_MESSAGES.unavailable;
        setResult((prev) => ({
          filtersKey,
          token,
          events: prev?.filtersKey === filtersKey ? prev.events : NO_EVENTS,
          error,
        }));
      }
    };

    load();
    return () => controller.abort();
  }, [active, cobotId, dateFrom, dateTo, typesKey, filtersKey, token]);

  useEffect(() => {
    if (!active || autoRefreshMs <= 0) return;
    const id = setInterval(() => setToken((t) => t + 1), autoRefreshMs);
    return () => clearInterval(id);
  }, [active, autoRefreshMs]);

  const refresh = useCallback(() => setToken((t) => t + 1), []);

  const current = active && result?.filtersKey === filtersKey ? result : null;

  return {
    events: current?.events ?? NO_EVENTS,
    error: current?.error ?? null,
    isLoading: active && current === null,
    isRefreshing: current !== null && current.token !== token,
    refresh,
  };
};
