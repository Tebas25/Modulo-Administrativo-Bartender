export type EventType =
  'InfoRobot' | 'InfoSistema' | 'Warning' | 'ErrorRobot' | 'ErrorSistema';

export interface EventDto {
  cobot_id: string;
  fecha: string;
  evento_id: string;
  tipo_evento: EventType;
  descripcion: string;
}

export interface GetEventsParams {
  cobotId: string;
  dateFrom?: string;
  dateTo?: string;
  types: EventType[];
}
