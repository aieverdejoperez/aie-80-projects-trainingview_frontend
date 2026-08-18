// Test de CONTRATO + MOCKS — business/reports.
//
// La v1 de este test comprobaba que un fixture propio parseaba su schema. Servía de poco:
// el problema de Informes no era el shape, era que sus cifras salían de un JSON escrito a
// mano y no tenían por qué coincidir con las del Resumen. Dos pantallas del mismo producto
// diciendo dos ingresos distintos es el producto mintiendo.
//
// Así que lo que se fija aquí es justo eso: **QUE INFORMES Y RESUMEN CUENTEN LO MISMO**.
// Las aserciones comparan las dos respuestas HTTP entre sí, no contra un valor escrito a
// mano, así que el día que el backend real implemente los dos endpoints este test seguirá
// siendo la definición de «están de acuerdo».
//
// Además se fija la aritmética que ningún gráfico puede desmentir: lo emitido cuadra con
// cobrado + pendiente + vencido, las cuotas por servicio suman el MRR, y la previsión ES el
// recurrente contratado (no una recta ajustada a la curva).
//
// Patrón: server msw/node + imports dinámicos tras fijar la base URL.

import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

// Los tipos de los módulos se traen con `import type * as`, que TypeScript BORRA al
// compilar: no cargan nada en tiempo de ejecución, así que el patrón de importar los
// módulos de verdad más tarde (ya con la base URL fijada) se mantiene intacto.
import type * as DashboardContractNs from '../../../dashboard/api/contracts/business-dashboard.contract';
import type * as DashboardMocksNs from '../../../dashboard/api/mocks/business-dashboard.handlers';
import type * as ServicesMocksNs from '../../../services/api/mocks/business-services.handlers';
import type * as SubscriptionsMocksNs from '../../../subscriptions/api/mocks/business-subscriptions.handlers';
import type * as ReportsMocksNs from '../mocks/business-reports.handlers';
import type * as ReportsContractNs from './business-reports.contract';

const server = setupServer();

type ReportsContract = typeof ReportsContractNs;
type ReportsMocks = typeof ReportsMocksNs;
type DashboardContract = typeof DashboardContractNs;
type DashboardMocks = typeof DashboardMocksNs;
type SubscriptionsMocks = typeof SubscriptionsMocksNs;
type ServicesMocks = typeof ServicesMocksNs;

let api: ReportsContract;
let mocks: ReportsMocks;
let dashApi: DashboardContract;
let dashMocks: DashboardMocks;
let subsMocks: SubscriptionsMocks;
let servicesMocks: ServicesMocks;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  mocks = await import('../mocks/business-reports.handlers');
  api = await import('./business-reports.contract');
  dashMocks = await import('../../../dashboard/api/mocks/business-dashboard.handlers');
  dashApi = await import('../../../dashboard/api/contracts/business-dashboard.contract');
  subsMocks = await import('../../../subscriptions/api/mocks/business-subscriptions.handlers');
  servicesMocks = await import('../../../services/api/mocks/business-services.handlers');
  server.use(
    ...mocks.businessReportsHandlers,
    ...dashMocks.businessDashboardHandlers,
    ...subsMocks.businessSubscriptionsHandlers,
  );
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  subsMocks.resetSubscriptionsFixture();
  servicesMocks.resetServicesFixture();
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

describe('business/reports · handlers MSW (spec ejecutable del backend)', () => {
  it('golden: la respuesta cumple el contrato', async () => {
    const reports = await api.getBusinessReports();
    expect(() => api.BusinessReportsSchema.parse(reports)).not.toThrow();
    expect(reports.revenue.length).toBeGreaterThan(0);
  });

  it('strict: una clave extra en la respuesta lanza', async () => {
    const reports = await api.getBusinessReports();
    expect(() => api.BusinessReportsSchema.parse({ ...reports, __extra: 1 })).toThrow();
  });

  // ── Lo que de verdad importa: que las dos pantallas digan lo mismo ──────

  describe('coherencia con el RESUMEN', () => {
    it('el RECURRENTE es idéntico en Informes y en Resumen', async () => {
      const reports = await api.getBusinessReports();
      const dashboard = await dashApi.getBusinessDashboard();

      expect(reports.forecast.mrrCents).toBe(dashboard.recurringRevenue.currentCents);
    });

    it('la SERIE de ingresos es la misma, mes a mes', async () => {
      const reports = await api.getBusinessReports();
      const dashboard = await dashApi.getBusinessDashboard();

      expect(reports.revenue.map((p) => p.month)).toEqual(
        dashboard.revenueTrend.map((p) => p.month),
      );
      expect(reports.revenue.map((p) => p.amountCents)).toEqual(
        dashboard.revenueTrend.map((p) => p.amountCents),
      );
      // Y el mes abierto es el mismo en las dos: si una lo marcara y la otra no, una de las
      // dos estaría comparando medio mes contra doce meses cerrados.
      expect(reports.revenue.map((p) => p.partial)).toEqual(
        dashboard.revenueTrend.map((p) => p.partial),
      );
    });

    it('la caja del mes en curso coincide con la previsión del Resumen', async () => {
      const reports = await api.getBusinessReports();
      const dashboard = await dashApi.getBusinessDashboard();

      const currentInReports = reports.revenue.find((p) => p.month === reports.month);
      expect(currentInReports?.amountCents).toBe(dashboard.collections.expectedCents);
    });

    it('siguen coincidiendo DESPUÉS de cancelar una suscripción', async () => {
      // El punto del test: no basta con que cuadren con los datos de partida. Cualquier
      // cambio tiene que moverlas a las dos a la vez, o volveríamos al fixture desfasado.
      const { subscriptions } = await import(
        '../../../subscriptions/api/contracts/business-subscriptions.contract'
      ).then((m) => m.getBusinessSubscriptions());
      const victim = subscriptions.find((sub) => sub.status === 'active');
      expect(victim).toBeDefined();

      const { cancelBusinessSubscription } = await import(
        '../../../subscriptions/api/contracts/business-subscriptions.contract'
      );
      await cancelBusinessSubscription(victim?.id ?? '');

      const reports = await api.getBusinessReports();
      const dashboard = await dashApi.getBusinessDashboard();
      expect(reports.forecast.mrrCents).toBe(dashboard.recurringRevenue.currentCents);
    });
  });

  // ── Aritmética que ningún gráfico puede desmentir ───────────────────────

  describe('facturado frente a cobrado', () => {
    it('lo emitido es cobrado + pendiente + vencido', async () => {
      const { collection } = await api.getBusinessReports();
      expect(collection.invoicedCents).toBe(
        collection.collectedCents + collection.outstandingCents + collection.overdueCents,
      );
    });

    it('el porcentaje cobrado se corresponde con los importes', async () => {
      const { collection } = await api.getBusinessReports();
      const expected =
        collection.invoicedCents > 0
          ? Math.round((collection.collectedCents / collection.invoicedCents) * 100)
          : 0;
      expect(collection.collectedPct).toBe(expected);
    });

    it('lo RECTIFICADO no cuenta como deuda', async () => {
      const { collection } = await api.getBusinessReports();
      // Una rectificativa es una factura anulada. Si se colara en el pendiente o en el
      // vencido, el informe diría que te deben un dinero que nadie te debe. Se declara
      // aparte (para poder verla) pero queda FUERA de la identidad de lo emitido.
      expect(collection.rectifiedCents).toBeGreaterThan(0);
      expect(
        collection.collectedCents + collection.outstandingCents + collection.overdueCents,
      ).toBe(collection.invoicedCents);
    });
  });

  describe('rentabilidad por servicio', () => {
    it('las aportaciones por servicio SUMAN el MRR total', async () => {
      const reports = await api.getBusinessReports();
      const sum = reports.services.reduce((acc, service) => acc + service.mrrCents, 0);
      // Si no sumaran, el ranking estaría escondiendo ingreso —típicamente el de un
      // servicio archivado que sigue cobrando— y las cuotas no querrían decir nada.
      expect(sum).toBe(reports.forecast.mrrCents);
    });

    it('viene ordenado de mayor a menor aportación', async () => {
      const { services } = await api.getBusinessReports();
      const amounts = services.map((service) => service.mrrCents);
      expect([...amounts].sort((a, b) => b - a)).toEqual(amounts);
    });

    it('el ticket medio es la aportación entre los clientes que la producen', async () => {
      const { services } = await api.getBusinessReports();
      for (const service of services) {
        expect(service.avgTicketCents).toBe(
          Math.round(service.mrrCents / service.liveSubscriptions),
        );
      }
    });

    it('no lista servicios sin nadie dentro', async () => {
      const { services } = await api.getBusinessReports();
      for (const service of services) {
        expect(service.liveSubscriptions).toBeGreaterThan(0);
      }
    });
  });

  describe('previsión', () => {
    it('ES el recurrente contratado, no una extrapolación de la curva', async () => {
      const { forecast } = await api.getBusinessReports();
      expect(forecast.nextMonthCents).toBe(forecast.mrrCents);
    });

    it('el ingreso en riesgo nunca supera al recurrente', async () => {
      const { forecast } = await api.getBusinessReports();
      expect(forecast.atRiskCents).toBeLessThanOrEqual(forecast.mrrCents);
    });

    it('el mes de la previsión es el siguiente al mes en curso', async () => {
      const reports = await api.getBusinessReports();
      expect(mocks.reportsNextMonth() > reports.month).toBe(true);
    });
  });

  describe('agregados de la serie', () => {
    it('la media se calcula SOLO sobre meses cerrados', async () => {
      const reports = await api.getBusinessReports();
      const closed = reports.revenue.filter((point) => !point.partial);
      const expected = Math.round(
        closed.reduce((acc, point) => acc + point.amountCents, 0) / closed.length,
      );
      // Meter el mes a medias hunde la media y convierte el listón del gráfico en ruido.
      expect(reports.averageCents).toBe(expected);
    });

    it('el total es la suma de la serie entera', async () => {
      const reports = await api.getBusinessReports();
      expect(reports.totalCents).toBe(
        reports.revenue.reduce((acc, point) => acc + point.amountCents, 0),
      );
    });
  });

  describe('retención', () => {
    it('hay un punto por mes de la serie', async () => {
      const reports = await api.getBusinessReports();
      expect(reports.retention.map((p) => p.month)).toEqual(reports.revenue.map((p) => p.month));
    });

    it('el porcentaje se corresponde con las bajas sobre la cartera de inicio', async () => {
      const { retention } = await api.getBusinessReports();
      for (const point of retention) {
        if (point.startedWith === 0) continue;
        expect(point.retentionPct).toBe(
          Math.round(((point.startedWith - point.churned) / point.startedWith) * 100),
        );
      }
    });
  });
});
