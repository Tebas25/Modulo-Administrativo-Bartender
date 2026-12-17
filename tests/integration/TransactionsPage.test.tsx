import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../src/api/axios.instance';
import { TRANSACTIONS_ERROR_MESSAGES } from '../../src/constants/endpoints.constants';
import TransactionsPage from '../../src/pages/TransactionsPage';
import { formatDateTime } from '../../src/utils/date';
import {
  COBOTS,
  COBOTS_URL,
  countCalls,
  mockGet,
  networkError,
  ok,
} from '../helpers/catalog';
import {
  DASHBOARD,
  DASHBOARD_URL,
  EMPTY_DASHBOARD,
  makeTransactions,
  PREVIOUS_DASHBOARD,
  TRANSACTIONS_PAGE,
  TRANSACTIONS_URL,
} from '../helpers/transactions';

// El selector de cobots es el único botón con aria-expanded="false" mientras la lista está cerrada.
const getCobotTrigger = () => screen.getByRole('button', { expanded: false });
const getRefreshButton = () =>
  screen.getByRole('button', { name: 'Actualizar' });

async function chooseCobot(user: UserEvent, name = 'Cobot JAKA') {
  await waitFor(() => expect(getCobotTrigger()).toBeEnabled());
  await user.click(getCobotTrigger());
  await user.click(screen.getByRole('option', { name }));
}

type Params = Record<string, string | number>;

// Servidor falso que sí ve los parámetros de cada petición (paginación, periodo actual/anterior).
const serveWith = (handlers: {
  dashboard?: (params: Params) => unknown;
  transactions?: (params: Params) => unknown;
}) =>
  vi
    .spyOn(apiClient, 'get')
    .mockImplementation(async (url: string, config?: unknown) => {
      const params = ((config as { params?: Params } | undefined)?.params ??
        {}) as Params;
      if (url === COBOTS_URL) return ok(COBOTS);
      if (url === DASHBOARD_URL) {
        return ok((handlers.dashboard ?? (() => DASHBOARD))(params));
      }
      if (url === TRANSACTIONS_URL) {
        return ok((handlers.transactions ?? (() => TRANSACTIONS_PAGE))(params));
      }
      throw new Error(`Sin ruta simulada para GET ${url}`);
    });

// Servidor falso simple: cada URL responde con una función sin parámetros.
const serve = (
  options: { dashboard?: () => unknown; transactions?: () => unknown } = {},
) =>
  mockGet({
    [COBOTS_URL]: () => COBOTS,
    [DASHBOARD_URL]: () => (options.dashboard ?? (() => DASHBOARD))(),
    [TRANSACTIONS_URL]: () =>
      (options.transactions ?? (() => TRANSACTIONS_PAGE))(),
  });

const lastParams = (get: { mock: { calls: unknown[][] } }, url: string) => {
  const calls = get.mock.calls.filter(([calledUrl]) => calledUrl === url);
  return (calls[calls.length - 1][1] as { params: Record<string, string> })
    .params;
};

describe('TransactionsPage', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  it('al entrar pide elegir un cobot y no muestra métricas ni tabla', async () => {
    mockGet({ [COBOTS_URL]: () => COBOTS });
    render(<TransactionsPage />);

    expect(
      screen.getByRole('heading', { name: 'Monitoreo de transacciones' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Elija un cobot para ver sus transacciones.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(getCobotTrigger()).toBeEnabled());
    expect(getRefreshButton()).toBeDisabled();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('propone por defecto los últimos 7 días, de hoy hacia atrás', async () => {
    mockGet({ [COBOTS_URL]: () => COBOTS });
    render(<TransactionsPage />);

    const from = (screen.getByLabelText('Desde') as HTMLInputElement).value;
    const to = (screen.getByLabelText('Hasta') as HTMLInputElement).value;
    const days = (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;

    expect(days).toBe(7);
    await waitFor(() => expect(getCobotTrigger()).toBeEnabled());
  });

  it('sin cobot no consulta el dashboard ni las transacciones', async () => {
    const get = serve();
    render(<TransactionsPage />);
    await waitFor(() => expect(getCobotTrigger()).toBeEnabled());

    expect(countCalls(get, DASHBOARD_URL)).toBe(0);
    expect(countCalls(get, TRANSACTIONS_URL)).toBe(0);
  });

  it('al elegir un cobot muestra los indicadores con la comparación contra el periodo anterior', async () => {
    const user = userEvent.setup();
    // El periodo anterior termina antes que el actual: se distingue por fecha_fin.
    const periodEnds: string[] = [];
    serveWith({
      dashboard: (params) => {
        periodEnds.push(String(params.fecha_fin));
        return periodEnds.length === 1 || params.fecha_fin >= periodEnds[0]
          ? DASHBOARD
          : PREVIOUS_DASHBOARD;
      },
    });
    render(<TransactionsPage />);

    await chooseCobot(user);

    expect(await screen.findByText('$120.00')).toBeInTheDocument(); // ingresos
    expect(screen.getByText('20')).toBeInTheDocument(); // pedidos
    expect(screen.getByText('$6.00')).toBeInTheDocument(); // ticket
    expect(screen.getByTitle('Mojito Clásico')).toBeInTheDocument(); // más vendida
    expect(screen.getByText('11 pedidos')).toBeInTheDocument();
    expect(await screen.findByText(/\+20 %/)).toBeInTheDocument(); // ingresos 120 vs 100
    expect(screen.getByText(/−20 %/)).toBeInTheDocument(); // pedidos 20 vs 25
    expect(screen.getByText(/\+50 %/)).toBeInTheDocument(); // ticket 6 vs 4
  });

  it('consulta dashboard y transacciones con el cobot elegido y el rango en formato ISO', async () => {
    const user = userEvent.setup();
    const get = serve();
    render(<TransactionsPage />);

    await chooseCobot(user);
    await screen.findByRole('table', { name: /Transacciones del cobot/ });

    const dashboardParams = lastParams(get, DASHBOARD_URL);
    const pageParams = lastParams(get, TRANSACTIONS_URL);
    expect(dashboardParams.cobot_id).toBe('CBT000T');
    expect(dashboardParams.tz).toBe(
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    );
    expect(pageParams).toMatchObject({
      cobot_id: 'CBT000T',
      skip: 0,
      limit: 10,
    });
    expect(pageParams.fecha_inicio).toMatch(/Z$/);
    expect(pageParams.fecha_fin).toMatch(/Z$/);
  });

  it('lista las transacciones con fecha local, bebida e ingreso', async () => {
    const user = userEvent.setup();
    serve();
    render(<TransactionsPage />);

    await chooseCobot(user);
    const table = await screen.findByRole('table', {
      name: /Transacciones del cobot/,
    });

    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText('Mojito Clásico')).toBeInTheDocument();
    expect(
      within(rows[0]).getByText(formatDateTime('2026-03-07T23:30:00+00:00')),
    ).toBeInTheDocument();
    expect(within(rows[0]).getByText('$5.50')).toBeInTheDocument();
    expect(within(rows[1]).getByText('$6.60')).toBeInTheDocument();
    expect(screen.getByText('Mostrando 1–2 de 2')).toBeInTheDocument();
  });

  it('sin transacciones en el periodo lo indica y los gráficos quedan vacíos', async () => {
    const user = userEvent.setup();
    serve({
      dashboard: () => EMPTY_DASHBOARD,
      transactions: () => ({ total: 0, items: [] }),
    });
    render(<TransactionsPage />);

    await chooseCobot(user);

    expect(
      await screen.findByText('No hay transacciones en este periodo.', {
        selector: 'td',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText('No hay transacciones en este periodo.').length,
    ).toBeGreaterThan(1);
    expect(screen.getByText('—')).toBeInTheDocument(); // sin bebida más vendida
  });

  it('pagina de 10 en 10 y pide el skip correspondiente', async () => {
    const user = userEvent.setup();
    const get = serveWith({
      transactions: (params) => {
        const skip = Number(params.skip);
        return {
          total: 25,
          items: makeTransactions(Math.min(10, 25 - skip), skip),
        };
      },
    });
    render(<TransactionsPage />);

    await chooseCobot(user);
    expect(await screen.findByText('Mostrando 1–10 de 25')).toBeInTheDocument();
    expect(screen.getByText('Bebida 1')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(
      await screen.findByText('Mostrando 11–20 de 25'),
    ).toBeInTheDocument();
    expect(screen.getByText('Bebida 11')).toBeInTheDocument();
    expect(lastParams(get, TRANSACTIONS_URL).skip).toBe(10);

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(
      await screen.findByText('Mostrando 21–25 de 25'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled();
  });

  it('cambiar un filtro devuelve la tabla a la primera página', async () => {
    const user = userEvent.setup();
    const get = serveWith({
      transactions: (params) => ({
        total: 25,
        items: makeTransactions(10, Number(params.skip)),
      }),
    });
    render(<TransactionsPage />);
    await chooseCobot(user);
    await screen.findByText('Mostrando 1–10 de 25');
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    await screen.findByText('Mostrando 11–20 de 25');

    fireEvent.change(screen.getByLabelText('Desde'), {
      target: { value: '2026-01-01' },
    });

    expect(await screen.findByText('Mostrando 1–10 de 25')).toBeInTheDocument();
    expect(lastParams(get, TRANSACTIONS_URL).skip).toBe(0);
  });

  it('cambiar de cobot vuelve a consultar con el nuevo cobot', async () => {
    const user = userEvent.setup();
    const get = serve();
    render(<TransactionsPage />);
    await chooseCobot(user, 'Cobot JAKA');
    await screen.findByRole('table', { name: /Transacciones del cobot/ });

    await user.click(getCobotTrigger());
    await user.click(screen.getByRole('option', { name: 'Cobot Norte' }));

    await waitFor(() =>
      expect(lastParams(get, DASHBOARD_URL).cobot_id).toBe('CBT001'),
    );
    expect(lastParams(get, TRANSACTIONS_URL).cobot_id).toBe('CBT001');
  });

  it('"Actualizar" repite las consultas', async () => {
    const user = userEvent.setup();
    const get = serve();
    render(<TransactionsPage />);
    await chooseCobot(user);
    await screen.findByRole('table', { name: /Transacciones del cobot/ });
    const before = countCalls(get, TRANSACTIONS_URL);

    await user.click(getRefreshButton());

    await waitFor(() =>
      expect(countCalls(get, TRANSACTIONS_URL)).toBe(before + 1),
    );
  });

  describe('validación del rango de fechas', () => {
    it('avisa y no consulta si la fecha inicial es posterior a la final', async () => {
      const user = userEvent.setup();
      const get = serve();
      render(<TransactionsPage />);
      await chooseCobot(user);
      await screen.findByRole('table', { name: /Transacciones del cobot/ });
      const before = countCalls(get, DASHBOARD_URL);

      fireEvent.change(screen.getByLabelText('Hasta'), {
        target: { value: '2020-01-01' },
      });
      fireEvent.change(screen.getByLabelText('Desde'), {
        target: { value: '2030-01-01' },
      });

      expect(
        await screen.findByText(
          'La fecha inicial no puede ser posterior a la fecha final.',
        ),
      ).toBeInTheDocument();
      expect(countCalls(get, DASHBOARD_URL)).toBe(before);
      expect(getRefreshButton()).toBeDisabled();
    });

    it('avisa si falta una de las fechas', async () => {
      const user = userEvent.setup();
      serve();
      render(<TransactionsPage />);
      await chooseCobot(user);

      fireEvent.change(screen.getByLabelText('Desde'), {
        target: { value: '' },
      });

      expect(
        await screen.findByText('Seleccione la fecha inicial y la final.'),
      ).toBeInTheDocument();
    });

    it('avisa si el rango supera los 366 días', async () => {
      const user = userEvent.setup();
      serve();
      render(<TransactionsPage />);
      await chooseCobot(user);

      fireEvent.change(screen.getByLabelText('Hasta'), {
        target: { value: '2030-01-01' },
      });
      fireEvent.change(screen.getByLabelText('Desde'), {
        target: { value: '2026-01-01' },
      });

      expect(
        await screen.findByText('El rango máximo es de 366 días.'),
      ).toBeInTheDocument();
    });
  });

  describe('errores', () => {
    it('si falla la carga de cobots muestra el error y no pide transacciones', async () => {
      const get = mockGet({
        [COBOTS_URL]: () => {
          throw networkError();
        },
      });
      render(<TransactionsPage />);

      expect(await screen.findByRole('alert')).toBeInTheDocument();
      expect(countCalls(get, DASHBOARD_URL)).toBe(0);
    });

    it('si falla el dashboard o las transacciones muestra el mensaje amigable', async () => {
      const user = userEvent.setup();
      serve({
        dashboard: () => {
          throw networkError();
        },
        transactions: () => {
          throw networkError();
        },
      });
      render(<TransactionsPage />);

      await chooseCobot(user);

      expect(
        await screen.findByText(TRANSACTIONS_ERROR_MESSAGES.unavailable),
      ).toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });
  });
});
