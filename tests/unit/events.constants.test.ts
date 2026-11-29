import { describe, expect, it } from 'vitest';
import {
  EVENT_TYPE_LABELS,
  EVENT_TYPE_OPTIONS,
} from '../../src/constants/events.constants';

describe('constantes de eventos', () => {
  it('tiene una etiqueta en español para cada tipo de evento', () => {
    expect(EVENT_TYPE_LABELS).toEqual({
      InfoRobot: 'Info robot',
      InfoSistema: 'Info sistema',
      Warning: 'Advertencia',
      ErrorRobot: 'Error robot',
      ErrorSistema: 'Error sistema',
    });
  });

  it('EVENT_TYPE_OPTIONS expone un { value, label } por tipo, en el mismo orden', () => {
    expect(EVENT_TYPE_OPTIONS).toEqual([
      { value: 'InfoRobot', label: 'Info robot' },
      { value: 'InfoSistema', label: 'Info sistema' },
      { value: 'Warning', label: 'Advertencia' },
      { value: 'ErrorRobot', label: 'Error robot' },
      { value: 'ErrorSistema', label: 'Error sistema' },
    ]);
  });
});
