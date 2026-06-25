import type { RouteObject } from 'react-router-dom';
import { AppShell } from './shell/AppShell';

// Las páginas reusan los mismos componentes React que apps/web.
// Solo el routing y el provider cambian.
export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      {
        index: true,
        lazy: () => import('./pages/DashboardPage').then((m) => ({ Component: m.DashboardPage })),
      },
      {
        path: 'planning',
        lazy: () => import('./pages/PlanningPage').then((m) => ({ Component: m.PlanningPage })),
      },
      {
        path: 'siku',
        lazy: () => import('./pages/SikuPage').then((m) => ({ Component: m.SikuPage })),
      },
    ],
  },
  {
    path: '/auth',
    lazy: () => import('./pages/AuthPage').then((m) => ({ Component: m.AuthPage })),
  },
];
