import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  COBOT_ERROR_MESSAGES,
  EVENTS_ERROR_MESSAGES,
} from '../../src/constants/endpoints.constants';
import EventsPage from '../../src/pages/EventsPage';
import type { EventDto } from '../../src/types/events.dto';
import { formatDateTime } from '../../src/utils/date';
import {
  COBOTS,
  COBOTS_URL,
  countCalls,
  mockGet,
  networkError,
} from '../helpers/catalog';
import { EVENTS, EVENTS_URL, makeEvents } from '../helpers/events';

// El selector de cobots es el único botón con aria-expanded="false" mientras la lista está cerrada.
const getCobotTrigger = () => screen.getByRole('button', { expanded: false });
const getRefreshButton = () =>
  screen.getByRole('button', { name: 'Actualizar' });
const getAutoRefreshSwitch = () =>
  screen.getByRole('switch', {
    name: 'Actualizar automáticamente cada 15 segundos',
  });

async function chooseCobot(user: UserEvent, name: string) {
  await waitFor(() => expect(getCobotTrigger()).toBeEnabled());
  await user.click(getCobotTrigger());
  await user.click(screen.getByRole('option', { name }));
}

const eventsTable = () =>
  screen.findByRole('table', {
    name: 'Eventos registrados por el cobot seleccionado',
  });

// Parámetros con los que se hizo la última consulta de eventos.
const lastParams = (get: { mock: { calls: unknown[][] } }) => {
  const calls = get.mock.calls.filter(([url]) => url === EVENTS_URL);
  return (calls[calls.length - 1][1] as { params: Record<string, unknown> })
    .params;
};

describe('EventsPage', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('al entrar pide elegir un cobot y no consulta eventos ni muestra tabla', async () => {
    const get = mockGet({ [COBOTS_URL]: () => COBOTS });
    render(<EventsPage />);

    expect(
      screen.getByRole('heading', { name: 'Monitoreo de eventos' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Elija un cobot para ver sus eventos.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(getCobotTrigger()).toBeEnabled());
    expect(getRefreshButton()).toBeDisabled();
    expect(getAutoRefreshSwitch()).toBeDisabled();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(countCalls(get, EVENTS_URL)).toBe(0);
  });

  it('mientras carga la lista de cobots el selector está bloqueado', () => {
    mockGet({ [COBOTS_URL]: () => new Promise(() => {}) });
    render(<EventsPage />);

    expect(screen.getByRole('button', { expanded: false })).toBeDisabled();
    expect(screen.getByText('Cargando...')).toBeInTheDocument();
  });

  it('al elegir un cobot muestra la carga y luego la tabla con sus eventos', async () => {
    const user = userEvent.setup();
    let release!: (events: EventDto[]) => void;
    const pending = new Promise<EventDto[]>((resolve) => {
      release = resolve;
    });
    mockGet({ [COBOTS_URL]: () => COBOTS, [EVENTS_URL]: () => pending });
    render(<EventsPage />);

    await chooseCobot(user, 'Cobot JAKA');
    expect(await screen.findByRole('status')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    await act(async () => {
      release(EVENTS);
    });

    const table = await eventsTable();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(within(table).getByText('EVT-001')).toBeInTheDocument();
    expect(
      within(table).getByText('Fallo al tomar la botella'),
    ).toBeInTheDocument();
    expect(within(table).getByText('Info robot')).toBeInTheDocument();
    expect(within(table).getByText('Error robot')).toBeInTheDocument();
    expect(
      within(table).getByText(
        // Node reciente formatea la hora con espacios especiales (U+202F);
        // Testing Library los normaliza a un espacio normal en el DOM.
        formatDateTime(EVENTS[0].fecha).replace(/\s+/g, ' '),
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('Mostrando 1–2 de 2')).toBeInTheDocument();
  });

  it('consulta los eventos del cobot elegido sin fechas ni tipos', async () => {
    const user = userEvent.setup();
    const get = mockGet({
      [COBOTS_URL]: () => COBOTS,
      [EVENTS_URL]: () => EVENTS,
    });
    render(<EventsPage />);

    await chooseCobot(user, 'Cobot Norte');
    await eventsTable();

    const params = lastParams(get);
    expect(params.cobot_id).toBe('CBT001');
    expect(params.fecha_inicio).toBeUndefined();
    expect(params.fecha_fin).toBeUndefined();
    expect(params.tipo_evento).toBeUndefined();
  });

  it('si el cobot no tiene eventos muestra el mensaje de tabla vacía y no la paginación', async () => {
    const user = userEvent.setup();
    mockGet({ [COBOTS_URL]: () => COBOTS, [EVENTS_URL]: () => [] });
    render(<EventsPage />);

    await chooseCobot(user, 'Cobot JAKA');

    expect(
      await screen.findByText('No hay eventos que coincidan con los filtros.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('navigation', { name: 'Paginación' }),
    ).not.toBeInTheDocument();
  });

  it('si falla la consulta de eventos muestra el error y no dibuja la tabla', async () => {
    const user = userEvent.setup();
    mockGet({
      [COBOTS_URL]: () => COBOTS,
      [EVENTS_URL]: () => {
        throw networkError();
      },
    });
    render(<EventsPage />);

    await chooseCobot(user, 'Cobot JAKA');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      EVENTS_ERROR_MESSAGES.unavailable,
    );
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('si falla la lista de cobots muestra el error y no permite consultar', async () => {
    mockGet({
      [COBOTS_URL]: () => {
        throw networkError();
      },
    });
    render(<EventsPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      COBOT_ERROR_MESSAGES.unavailable,
    );
    expect(
      screen.queryByText('Elija un cobot para ver sus eventos.'),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(getRefreshButton()).toBeDisabled();
  });

  it('al elegir tipos de evento los envía como filtro y vuelve a consultar', async () => {
    const user = userEvent.setup();
    const get = mockGet({
      [COBOTS_URL]: () => COBOTS,
      [EVENTS_URL]: () => EVENTS,
    });
    render(<EventsPage />);
    await chooseCobot(user, 'Cobot JAKA');
    await eventsTable();

    await user.click(screen.getByRole('button', { name: 'Advertencia' }));
    await user.click(screen.getByRole('button', { name: 'Error robot' }));

    await waitFor(() =>
      expect(lastParams(get).tipo_evento).toEqual(['Warning', 'ErrorRobot']),
    );
    expect(screen.getByRole('button', { name: 'Advertencia' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(screen.getByRole('button', { name: 'Advertencia' }));

    await waitFor(() =>
      expect(lastParams(get).tipo_evento).toEqual(['ErrorRobot']),
    );
  });

  it('al fijar las fechas las envía como inicio y fin del día y cada campo limita al otro', async () => {
    const user = userEvent.setup();
    const get = mockGet({
      [COBOTS_URL]: () => COBOTS,
      [EVENTS_URL]: () => EVENTS,
    });
    render(<EventsPage />);
    await chooseCobot(user, 'Cobot JAKA');
    await eventsTable();

    fireEvent.change(screen.getByLabelText('Desde'), {
      target: { value: '2026-03-01' },
    });
    fireEvent.change(screen.getByLabelText('Hasta'), {
      target: { value: '2026-03-05' },
    });

    await waitFor(() => {
      const params = lastParams(get);
      expect(params.fecha_inicio).toBe(
        new Date('2026-03-01T00:00:00').toISOString(),
      );
      expect(params.fecha_fin).toBe(
        new Date('2026-03-05T23:59:59.999').toISOString(),
      );
    });
    expect(screen.getByLabelText('Desde')).toHaveAttribute('max', '2026-03-05');
    expect(screen.getByLabelText('Hasta')).toHaveAttribute('min', '2026-03-01');
  });

  it('si la fecha inicial es posterior a la final avisa, oculta la tabla y no consulta', async () => {
    const user = userEvent.setup();
    const get = mockGet({
      [COBOTS_URL]: () => COBOTS,
      [EVENTS_URL]: () => EVENTS,
    });
    render(<EventsPage />);
    await chooseCobot(user, 'Cobot JAKA');
    await eventsTable();
    const callsBefore = countCalls(get, EVENTS_URL);

    fireEvent.change(screen.getByLabelText('Hasta'), {
      target: { value: '2026-03-01' },
    });
    await waitFor(() =>
      expect(countCalls(get, EVENTS_URL)).toBe(callsBefore + 1),
    );
    await eventsTable();
    const callsAfterValid = countCalls(get, EVENTS_URL);

    // jsdom no aplica el min/max del input: la validación es la de la página.
    fireEvent.change(screen.getByLabelText('Desde'), {
      target: { value: '2026-03-10' },
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'La fecha inicial no puede ser posterior a la fecha final.',
    );
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(getRefreshButton()).toBeDisabled();
    expect(getAutoRefreshSwitch()).toBeDisabled();
    expect(countCalls(get, EVENTS_URL)).toBe(callsAfterValid);

    fireEvent.change(screen.getByLabelText('Desde'), {
      target: { value: '2026-03-01' },
    });

    expect(await eventsTable()).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('pagina de 15 en 15 y al cambiar un filtro vuelve a la primera página', async () => {
    const user = userEvent.setup();
    mockGet({ [COBOTS_URL]: () => COBOTS, [EVENTS_URL]: () => makeEvents(20) });
    render(<EventsPage />);
    await chooseCobot(user, 'Cobot JAKA');
    const table = await eventsTable();

    expect(within(table).getAllByRole('row')).toHaveLength(16); // cabecera + 15
    expect(screen.getByText('Mostrando 1–15 de 20')).toBeInTheDocument();
    expect(within(table).getByText('EVT-001')).toBeInTheDocument();
    expect(within(table).queryByText('EVT-016')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(screen.getByText('Mostrando 16–20 de 20')).toBeInTheDocument();
    expect(within(await eventsTable()).getAllByRole('row')).toHaveLength(6); // cabecera + 5
    expect(screen.getByText('EVT-016')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Advertencia' }));

    await waitFor(() =>
      expect(screen.getByText('Mostrando 1–15 de 20')).toBeInTheDocument(),
    );
  });

  it('"Actualizar" vuelve a consultar y refleja los eventos nuevos', async () => {
    const user = userEvent.setup();
    let events: EventDto[] = EVENTS;
    const get = mockGet({
      [COBOTS_URL]: () => COBOTS,
      [EVENTS_URL]: () => events,
    });
    render(<EventsPage />);
    await chooseCobot(user, 'Cobot JAKA');
    await eventsTable();
    expect(getRefreshButton()).toBeEnabled();

    events = [
      ...EVENTS,
      { ...EVENTS[0], evento_id: 'EVT-003', descripcion: 'Evento nuevo' },
    ];
    await user.click(getRefreshButton());

    expect(await screen.findByText('Evento nuevo')).toBeInTheDocument();
    expect(countCalls(get, EVENTS_URL)).toBe(2);
  });

  it('si tras actualizar hay menos páginas, vuelve a mostrar una página válida', async () => {
    const user = userEvent.setup();
    let events = makeEvents(20);
    mockGet({ [COBOTS_URL]: () => COBOTS, [EVENTS_URL]: () => events });
    render(<EventsPage />);
    await chooseCobot(user, 'Cobot JAKA');
    await eventsTable();
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(screen.getByText('Página 2 de 2')).toBeInTheDocument();

    events = makeEvents(5);
    await user.click(getRefreshButton());

    expect(await screen.findByText('Mostrando 1–5 de 5')).toBeInTheDocument();
    expect(screen.getByText('Página 1 de 1')).toBeInTheDocument();
  });

  it('si falla una actualización conserva la tabla anterior y muestra el error', async () => {
    const user = userEvent.setup();
    let failing = false;
    mockGet({
      [COBOTS_URL]: () => COBOTS,
      [EVENTS_URL]: () => {
        if (failing) throw networkError();
        return EVENTS;
      },
    });
    render(<EventsPage />);
    await chooseCobot(user, 'Cobot JAKA');
    await eventsTable();

    failing = true;
    await user.click(getRefreshButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(
      EVENTS_ERROR_MESSAGES.unavailable,
    );
    expect(screen.getByText('Fallo al tomar la botella')).toBeInTheDocument();
  });

  it('el refresco automático consulta cada 15 segundos y se detiene al apagarlo', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const user = userEvent.setup();
    const get = mockGet({
      [COBOTS_URL]: () => COBOTS,
      [EVENTS_URL]: () => EVENTS,
    });
    render(<EventsPage />);
    await chooseCobot(user, 'Cobot JAKA');
    await eventsTable();
    expect(countCalls(get, EVENTS_URL)).toBe(1);

    await user.click(getAutoRefreshSwitch());
    expect(getAutoRefreshSwitch()).toHaveAttribute('aria-checked', 'true');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    await waitFor(() => expect(countCalls(get, EVENTS_URL)).toBe(2));

    await user.click(getAutoRefreshSwitch());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(45_000);
    });

    expect(getAutoRefreshSwitch()).toHaveAttribute('aria-checked', 'false');
    expect(countCalls(get, EVENTS_URL)).toBe(2);
  });

  it('al limpiar la selección del cobot vuelve a pedir que elija uno', async () => {
    const user = userEvent.setup();
    mockGet({ [COBOTS_URL]: () => COBOTS, [EVENTS_URL]: () => EVENTS });
    render(<EventsPage />);
    await chooseCobot(user, 'Cobot JAKA');
    await eventsTable();

    await user.click(screen.getByRole('button', { name: 'Limpiar selección' }));

    expect(
      screen.getByText('Elija un cobot para ver sus eventos.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(getRefreshButton()).toBeDisabled();
  });
});
