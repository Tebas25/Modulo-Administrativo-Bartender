import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EventTypeBadge } from '../../src/components/EventTypeBadge.component';
import { EVENT_TYPE_LABELS } from '../../src/constants/events.constants';
import type { EventType } from '../../src/types/events.dto';

const CLASS_BY_TYPE: Record<EventType, string> = {
  InfoRobot: 'bg-sky-100',
  InfoSistema: 'bg-slate-100',
  Warning: 'bg-amber-100',
  ErrorRobot: 'bg-red-100',
  ErrorSistema: 'bg-rose-200',
};

describe('EventTypeBadge', () => {
  it.each(Object.keys(EVENT_TYPE_LABELS) as EventType[])(
    'muestra la etiqueta y el color de %s',
    (type) => {
      render(<EventTypeBadge type={type} />);

      const badge = screen.getByText(EVENT_TYPE_LABELS[type]);
      expect(badge).toHaveClass(CLASS_BY_TYPE[type]);
    },
  );

  it('el ícono es decorativo (oculto para lectores de pantalla)', () => {
    const { container } = render(<EventTypeBadge type="Warning" />);

    expect(container.querySelector('svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });
});
