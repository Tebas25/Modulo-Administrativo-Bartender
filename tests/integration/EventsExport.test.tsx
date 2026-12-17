import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EXPORT_ERROR_MESSAGES } from '../../src/constants/endpoints.constants';
import EventsPage from '../../src/pages/EventsPage';
import { downloadExcel } from '../../src/utils/excel';
import { COBOTS, COBOTS_URL, mockGet } from '../helpers/catalog';
import { EVENTS, EVENTS_URL, makeEvents } from '../helpers/events';

vi.mock('../../src/utils/excel', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/utils/excel')>()),
  downloadExcel: vi.fn(),
}));

const getCobotTrigger = () => screen.getByRole('button', { expanded: false });
const getExportButton = () =>
  screen.getByRole('button', { name: 'Exportar a Excel' });

async function chooseCobot(user: UserEvent, name = 'Cobot JAKA') {
  await waitFor(() => expect(getCobotTrigger()).toBeEnabled());
  await user.click(getCobotTrigger());
  await user.click(screen.getByRole('option', { name }));
}

const lastReport = () =>
  vi.mocked(downloadExcel).mock.calls.at(-1)![0] as {
    fileName: string;
    rows: unknown[];
    filters: [string, string][];
  };

describe('EventsPage: exportar a Excel', () => {
  beforeEach(() => {
    vi.mocked(downloadExcel).mockReset();
  });

  it('está deshabilitado mientras no se elige un cobot', async () => {
    mockGet({ [COBOTS_URL]: () => COBOTS });
    render(<EventsPage />);
    await waitFor(() => expect(getCobotTrigger()).toBeEnabled());

    expect(getExportButton()).toBeDisabled();
  });

  it('está deshabilitado si no hay eventos que exportar', async () => {
    const user = userEvent.setup();
    mockGet({ [COBOTS_URL]: () => COBOTS, [EVENTS_URL]: () => [] });
    render(<EventsPage />);

    await chooseCobot(user);
    await screen.findByText('No hay eventos que coincidan con los filtros.');

    expect(getExportButton()).toBeDisabled();
  });

  it('exporta los eventos filtrados con el cobot elegido', async () => {
    const user = userEvent.setup();
    mockGet({ [COBOTS_URL]: () => COBOTS, [EVENTS_URL]: () => EVENTS });
    render(<EventsPage />);
    await chooseCobot(user);
    await screen.findByRole('table');

    await user.click(getExportButton());

    expect(downloadExcel).toHaveBeenCalledTimes(1);
    const report = lastReport();
    expect(report.rows).toEqual(EVENTS);
    expect(new Map(report.filters).get('Cobot')).toBe('Cobot JAKA');
  });

  it('exporta todos los eventos del filtro, no solo la página visible', async () => {
    const user = userEvent.setup();
    mockGet({
      [COBOTS_URL]: () => COBOTS,
      [EVENTS_URL]: () => makeEvents(40),
    });
    render(<EventsPage />);
    await chooseCobot(user);
    await screen.findByText('Mostrando 1–15 de 40');

    await user.click(getExportButton());

    expect(lastReport().rows).toHaveLength(40);
  });

  it('incluye en el reporte el rango de fechas y los tipos elegidos', async () => {
    const user = userEvent.setup();
    mockGet({ [COBOTS_URL]: () => COBOTS, [EVENTS_URL]: () => EVENTS });
    render(<EventsPage />);
    await chooseCobot(user);
    fireEvent.change(screen.getByLabelText('Desde'), {
      target: { value: '2026-03-01' },
    });
    fireEvent.change(screen.getByLabelText('Hasta'), {
      target: { value: '2026-03-05' },
    });
    await user.click(screen.getByRole('button', { name: 'Error robot' }));
    await screen.findByRole('table');

    await user.click(getExportButton());

    const filters = new Map(lastReport().filters);
    expect(filters.get('Desde')).toBe('01/03/2026');
    expect(filters.get('Hasta')).toBe('05/03/2026');
    expect(filters.get('Tipos de evento')).toBe('Error robot');
    expect(lastReport().fileName).toBe('eventos_CBT000T_2026-03-01_2026-03-05');
  });

  it('si falla la generación muestra el error', async () => {
    const user = userEvent.setup();
    vi.mocked(downloadExcel).mockRejectedValue(new Error('boom'));
    mockGet({ [COBOTS_URL]: () => COBOTS, [EVENTS_URL]: () => EVENTS });
    render(<EventsPage />);
    await chooseCobot(user);
    await screen.findByRole('table');

    await user.click(getExportButton());

    expect(
      await screen.findByText(EXPORT_ERROR_MESSAGES.failed),
    ).toBeInTheDocument();
    expect(getExportButton()).toBeEnabled();
  });
});
