import type { EventType } from '../types/events.dto';

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  InfoRobot: 'Info robot',
  InfoSistema: 'Info sistema',
  Warning: 'Advertencia',
  ErrorRobot: 'Error robot',
  ErrorSistema: 'Error sistema',
};

export const EVENT_TYPE_OPTIONS = (
  Object.keys(EVENT_TYPE_LABELS) as EventType[]
).map((value) => ({ value, label: EVENT_TYPE_LABELS[value] }));
