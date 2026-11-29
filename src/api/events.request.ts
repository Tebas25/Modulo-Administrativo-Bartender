import { isAxiosError, isCancel } from 'axios';
import type { EventDto, GetEventsParams } from '../types/events.dto';
import {
  API_BASE_URL,
  EVENTS_ERROR_MESSAGES,
  GET_EVENTS_ENDPOINT,
} from '../constants/endpoints.constants';
import { endOfLocalDayIso, startOfLocalDayIso } from '../utils/date';
import { apiClient } from './axios.instance';

export const getEvents = async (
  params: GetEventsParams,
  signal?: AbortSignal,
): Promise<EventDto[]> => {
  try {
    const url = `${API_BASE_URL}${GET_EVENTS_ENDPOINT}`;
    const response = await apiClient.get<EventDto[]>(url, {
      params: {
        cobot_id: params.cobotId,
        fecha_inicio: params.dateFrom
          ? startOfLocalDayIso(params.dateFrom)
          : undefined,
        fecha_fin: params.dateTo ? endOfLocalDayIso(params.dateTo) : undefined,
        tipo_evento: params.types.length > 0 ? params.types : undefined,
      },
      paramsSerializer: { indexes: null },
      signal,
    });
    return response.data;
  } catch (error) {
    if (isCancel(error)) throw error;
    if (isAxiosError(error)) {
      throw new Error(EVENTS_ERROR_MESSAGES.unavailable, { cause: error });
    }
    throw error;
  }
};
