import {
  CircleAlert,
  Info,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import { EVENT_TYPE_LABELS } from '../constants/events.constants';
import type { EventType } from '../types/events.dto';
import { cn } from '../utils/cn';

const CONFIG: Record<EventType, { icon: LucideIcon; className: string }> = {
  InfoRobot: {
    icon: Info,
    className: 'bg-sky-100 text-sky-900 ring-sky-600/30',
  },
  InfoSistema: {
    icon: Info,
    className: 'bg-slate-100 text-slate-800 ring-slate-500/30',
  },
  Warning: {
    icon: TriangleAlert,
    className: 'bg-amber-100 text-amber-900 ring-amber-600/30',
  },
  ErrorRobot: {
    icon: CircleAlert,
    className: 'bg-red-100 text-red-900 ring-red-600/30',
  },
  ErrorSistema: {
    icon: CircleAlert,
    className: 'bg-rose-200 text-rose-950 ring-rose-700/40',
  },
};

interface EventTypeBadgeProps {
  type: EventType;
}

export function EventTypeBadge({ type }: EventTypeBadgeProps) {
  const { icon: Icon, className } = CONFIG[type];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full px-3 py-1 text-base font-semibold whitespace-nowrap ring-1 ring-inset',
        className,
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {EVENT_TYPE_LABELS[type]}
    </span>
  );
}
