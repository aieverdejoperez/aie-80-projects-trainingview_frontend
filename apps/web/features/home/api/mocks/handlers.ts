import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import dashboardFx from './fixtures/home-dashboard.json';

const API = getApiBaseUrl();

export const homeHandlers = [
  http.get(`${API}/home/dashboard`, () => HttpResponse.json(dashboardFx)),
  http.get('/api/v1/home/dashboard', () => HttpResponse.json(dashboardFx)),
  http.get('*/home/dashboard', () => HttpResponse.json(dashboardFx)),
];

export const handlers = homeHandlers;
