import { API_BASE_URL } from '../../src/constants/endpoints.constants';
import type { EventDto } from '../../src/types/events.dto';

export const EVENTS_URL = `${API_BASE_URL}/api/v1/analytics/get-events`;

export const EVENTS: EventDto[] = [
  {
    cobot_id: 'CBT000T',
    fecha: '2026-03-01T10:00:00Z',
    evento_id: 'EVT-001',
    tipo_evento: 'InfoRobot',
    descripcion: 'Cobot listo para preparar bebidas',
  },
  {
    cobot_id: 'CBT000T',
    fecha: '2026-03-01T10:05:00Z',
    evento_id: 'EVT-002',
    tipo_evento: 'ErrorRobot',
    descripcion: 'Fallo al tomar la botella',
  },
];

// Genera n eventos con ids EVT-001, EVT-002... para probar la paginación.
export const makeEvents = (count: number): EventDto[] =>
  Array.from({ length: count }, (_, index) => ({
    cobot_id: 'CBT000T',
    fecha: '2026-03-01T10:00:00Z',
    evento_id: `EVT-${String(index + 1).padStart(3, '0')}`,
    tipo_evento: 'InfoSistema',
    descripcion: `Descripción ${index + 1}`,
  }));
