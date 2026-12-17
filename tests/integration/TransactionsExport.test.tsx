import { render, screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../src/api/axios.instance';
import { EXPORT_ERROR_MESSAGES } from '../../src/constants/endpoints.constants';
import TransactionsPage from '../../src/pages/TransactionsPage';
import { downloadExcel } from '../../src/utils/excel';
import { COBOTS, COBOTS_URL, ok } from '../helpers/catalog';
import {
  DASHBOARD,
  DASHBOARD_URL,
  makeTransactions,
  TRANSACTIONS_URL,
} from '../helpers/transactions';

vi.mock('../../src/utils/excel', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/utils/excel')>()),
  downloadExcel: vi.fn(),
}));

const getCobotTrigger = () => screen.getByRole('button', { expanded: false });
const getExportButton = () =>
  screen.getByRole('button', { name: 'Exportar a Excel' });

async function chooseCobot(user: UserEvent) {
  await waitFor(() => expect(getCobotTrigger()).toBeEnabled());
  await user.click(getCobotTrigger());
  await user.click(screen.getByRole('option', { name: 'Cobot JAKA' }));
}

// 230 transacciones en total; responde la página que pida el cliente.
const serve = (total = 230) =>
  vi
    .spyOn(apiClient, 'get')
    .mockImplementation(async (url: string, config?: unknown) => {
      if (url === COBOTS_URL) return ok(COBOTS);
      if (url === DASHBOARD_URL) return ok(DASHBOARD);
      const { skip, limit } = (
        config as { params: { skip: number; limit: number } }
      ).params;
      const count = Math.max(0, Math.min(limit, total - skip));
      return ok({ total, items: makeTransactions(count, skip) });
    });

describe('TransactionsPage: exportar a Excel', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.mocked(downloadExcel).mockReset();
  });

  it('está deshabilitado mientras no se elige un cobot', async () => {
    serve();
    render(<TransactionsPage />);
    await waitFor(() => expect(getCobotTrigger()).toBeEnabled());

    expect(getExportButton()).toBeDisabled();
  });

  it('está deshabilitado si el periodo no tiene transacciones', async () => {
    const user = userEvent.setup();
    serve(0);
    render(<TransactionsPage />);

    await chooseCobot(user);
    await screen.findByRole('table');

    expect(getExportButton()).toBeDisabled();
  });

  it('exporta todas las transacciones del filtro, no solo las 10 de la página', async () => {
    const user = userEvent.setup();
    const get = serve(230);
    render(<TransactionsPage />);
    await chooseCobot(user);
    await screen.findByText('Mostrando 1–10 de 230');

    await user.click(getExportButton());

    await waitFor(() => expect(downloadExcel).toHaveBeenCalledTimes(1));
    const report = vi.mocked(downloadExcel).mock.calls[0][0] as {
      rows: unknown[];
      fileName: string;
      filters: [string, string][];
    };
    expect(report.rows).toHaveLength(230);
    expect(report.fileName).toMatch(/^transacciones_CBT000T_/);
    expect(new Map(report.filters).get('Total de registros')).toBe('230');
    expect(new Map(report.filters).get('Cobot')).toBe('Cobot JAKA');
    const exportCalls = get.mock.calls.filter(
      ([url, config]) =>
        url === TRANSACTIONS_URL &&
        (config as { params: { limit: number } }).params.limit === 100,
    );
    expect(exportCalls).toHaveLength(3);
  });

  it('si falla la exportación muestra el error', async () => {
    const user = userEvent.setup();
    vi.mocked(downloadExcel).mockRejectedValue(new Error('boom'));
    serve(5);
    render(<TransactionsPage />);
    await chooseCobot(user);
    await screen.findByText('Mostrando 1–5 de 5');

    await user.click(getExportButton());

    expect(
      await screen.findByText(EXPORT_ERROR_MESSAGES.failed),
    ).toBeInTheDocument();
  });
});
