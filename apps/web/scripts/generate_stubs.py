"""Genera page.tsx stubs para todas las rutas del sidebar todavia sin implementar."""

from pathlib import Path

BASE = Path(__file__).resolve().parents[1] / 'app' / '(app)'

# (route_path, frame_id, title, subtitle, icon, phase, artifacts)
STUBS = [
    ('feed', 'R009', 'Feed Social', 'Tu timeline de actividad. Sigue a atletas, comparte sesiones, reacciona a logros.', 'users', 'Fase 5', ['CMP-R009-FEED-Timeline', 'CMP-R009-FEED-PostCard', 'API-GET-feed-timeline']),
    ('mensajes', 'R010', 'Mensajes', 'Chat 1:1 y grupos con tus coaches y equipos.', 'message', 'Fase 5', ['CMP-R010-MSG-Inbox', 'CMP-R010-MSG-Thread', 'API-GET-messages-list']),
    ('planning', 'R011', 'Planning', 'Calendario, sesiones, temporadas y biblioteca de entrenamientos.', 'calendar', 'Fase 4', None),
    ('planning/calendario', 'R011', 'Calendario', 'Vista mensual/semanal con drag & drop de sesiones.', 'calendar', 'Fase 4', ['PAGE-R011-Calendar', 'CMP-R011-CAL-MonthGrid', 'CMP-R011-CAL-DraggableSession']),
    ('planning/sesiones', 'R012', 'Sesiones', 'Editor de sesiones, plantillas, biblioteca propia.', 'session', 'Fase 4', ['PAGE-R012-Sessions', 'CMP-R012-EDITOR-Pane', 'CMP-R012-ZONE-DistBar']),
    ('planning/temporadas', 'R013', 'Temporadas', 'Periodización macrociclo + mesociclos + microciclos.', 'seasons', 'Fase 4', ['PAGE-R013-Seasons', 'CMP-R013-MACRO-Timeline']),
    ('planning/mis-coaches', 'R014', 'Mis Coaches', 'Coaches activos, pasados, propuestas pendientes.', 'coach', 'Fase 4', ['PAGE-R014-MyCoaches', 'CMP-R014-COACH-Card']),
    ('planning/mi-equipo', 'R015', 'Mi Equipo', 'Vista coach: 12 atletas, MRR, plan progress, SIKU scores.', 'team', 'Fase 4', ['PAGE-R015-MyTeam', 'CMP-R015-TEAM-Roster']),
    ('planning/performance', 'R016', 'Performance', 'CTL, ATL, TSB, ACWR, PRs por deporte.', 'perf', 'Fase 5', ['PAGE-R016-Performance', 'CMP-R016-CHART-CTL', 'API-GET-performance-metrics']),
    ('planning/biblioteca', 'R017', 'Biblioteca', 'Ejercicios, plantillas, colecciones, favoritos.', 'library', 'Fase 4', ['PAGE-R017-Library', 'CMP-R017-LIB-ExerciseCard']),
    ('monitoring', 'R018', 'Monitoring', 'Outdoor, indoor, test, dispositivos, streaming.', 'monitor', 'Fase 5', None),
    ('monitoring/outdoor', 'R018', 'Outdoor', 'GPS, mapas, pace/power/HR en tiempo real.', 'outdoor', 'Fase 5', ['PAGE-R018-Outdoor', 'CMP-R018-MAP-Live']),
    ('monitoring/indoor', 'R019', 'Indoor', 'Trainer, cinta, Concept2, ergometros.', 'indoor', 'Fase 5', ['PAGE-R019-Indoor']),
    ('monitoring/test', 'R020', 'Test / Training', 'Tests laboratorio: VO2max, FTP, lactato, escalonado.', 'test', 'Fase 5', ['PAGE-R020-Test']),
    ('monitoring/dispositivos', 'R021', 'Dispositivos', 'Garmin, Strava, Polar, Wahoo, Apple Health (iOS).', 'device', 'Fase 5', ['PAGE-R021-Devices', 'API-POST-device-pair']),
    ('monitoring/streaming', 'R022', 'Streaming', 'Live tracking + comentarios coach en sesion.', 'stream', 'Fase 6', ['PAGE-R022-Streaming', 'CMP-R022-STREAM-WS', 'API-WS-streaming-live']),
    ('social-training', 'R023', 'Social Training', 'Grupos, retos, rutas, eventos, gamificacion.', 'globe', 'Fase 5', None),
    ('social-training/grupos', 'R023', 'Grupos', 'Comunidades por deporte/ciudad/equipo.', 'group', 'Fase 5', ['PAGE-R023-Groups']),
    ('social-training/retos', 'R024', 'Retos', 'Challenges semanales/mensuales con XP + badges.', 'trophy', 'Fase 5', ['PAGE-R024-Challenges', 'CMP-R024-CHAL-Card']),
    ('social-training/rutas', 'R025', 'Rutas', 'Rutas compartidas + heatmap + segmentos.', 'route', 'Fase 5', ['PAGE-R025-Routes']),
    ('social-training/eventos', 'R026', 'Eventos', 'Carreras, gran fondos, triatlones cercanos.', 'event', 'Fase 5', ['PAGE-R026-Events']),
    ('social-training/gamificacion', 'R027', 'Gamificacion', 'XP, niveles, logros, leaderboard.', 'game', 'Fase 5', ['PAGE-R027-Gamification']),
    ('negocio', 'R029', 'Gestor Negocio', 'Dashboard, clientes, servicios, facturacion, reportes.', 'briefcase', 'Fase 6', None),
    ('negocio/dashboard', 'R029', 'Dashboard Negocio', 'KPIs MRR, churn, retencion, NPS.', 'dashboard', 'Fase 6', ['PAGE-R029-BizDashboard']),
    ('negocio/clientes', 'R030', 'Clientes', 'CRM coach: atletas activos, plan progress.', 'client', 'Fase 6', ['PAGE-R030-Clients']),
    ('negocio/servicios', 'R031', 'Servicios', 'Catalogo de servicios + pricing tiers.', 'service', 'Fase 6', ['PAGE-R031-Services']),
    ('negocio/facturacion', 'R032', 'Facturacion', 'Stripe Connect + VeriFactu + invoices TV-YYYY-NNNN.', 'bill', 'Fase 6', ['PAGE-R032-Billing', 'API-POST-stripe-checkout']),
    ('negocio/reportes', 'R034', 'Reportes', 'Analytics + exports CSV/PDF.', 'report', 'Fase 6', ['PAGE-R034-Reports']),
    ('negocio/marketing', 'R035', 'Marketing', 'Campanas, leads, conversion funnels.', 'marketing', 'Post-MVP', ['PAGE-R035-Marketing']),
    ('train-link', 'R036', 'Train-Link', 'Marketplace coach <-> atleta con contratos + pagos custodia.', 'link', 'Fase 6', None),
    ('train-link/network', 'R036', 'Network', 'Coaches certificados + filtros (deporte, idioma, precio).', 'network', 'Fase 6', ['PAGE-R036-Network']),
    ('train-link/propuestas', 'R037', 'Propuestas', 'Kanban: borrador -> negociacion -> firma -> activo.', 'proposal', 'Fase 6', ['PAGE-R037-Proposals']),
    ('train-link/contratos', 'R038', 'Contratos', 'Contratos TL-YYYY-NNNN + cool-off + desintermediation regex.', 'contract', 'Fase 6', ['PAGE-R038-Contracts']),
    ('train-link/pagos', 'R039', 'Pagos', 'Stripe Connect + holdback 60d + payout >=50EUR.', 'pay', 'Fase 6', ['PAGE-R039-Payments']),
    ('train-link/reviews', 'R040', 'Reviews', 'Bidirectional reviews + dispute resolution.', 'review', 'Fase 6', ['PAGE-R040-Reviews']),
    ('train-link/config', 'R041', 'Config', 'Tarifas, disponibilidad, payment methods.', 'cog', 'Fase 6', ['PAGE-R041-TLConfig']),
    ('marketplace', 'R042', 'Marketplace', 'Productos, eventos, empleo, cursos.', 'bag', 'Fase 6', ['PAGE-R042-Products', 'PAGE-R043-Events', 'PAGE-R044-Jobs', 'PAGE-R045-Courses']),
    ('settings', 'R047', 'Configuracion', 'Perfil, privacidad, notifs, integraciones, suscripcion, preferencias.', 'cog', 'Fase 5', None),
    ('settings/perfil', 'R047', 'Perfil', 'Datos personales, bio, avatar, handle.', 'profile', 'Fase 5', ['PAGE-R047-Profile']),
    ('settings/privacidad', 'R048', 'Privacidad', 'Visibility, RGPD export, delete account.', 'privacy', 'Fase 5', ['PAGE-R048-Privacy']),
    ('settings/notificaciones', 'R049', 'Notificaciones', 'Email, push, SMS (Twilio 10/dia), WhatsApp.', 'bell', 'Fase 5', ['PAGE-R049-Notifs']),
    ('settings/integraciones', 'R050', 'Integraciones', 'Garmin, Strava, Polar, Wahoo, Apple Health, Google Calendar.', 'plug', 'Fase 5', ['PAGE-R050-Integrations']),
    ('settings/suscripcion', 'R051', 'Suscripcion', 'Plan actual, upgrade/downgrade, billing history (TV-YYYY-NNNN).', 'star', 'Fase 5', ['PAGE-R051-Subscription']),
    ('settings/preferencias', 'R052', 'Preferencias', 'Idioma, tema, unidades (km/mi), zonas horarias.', 'sliders', 'Fase 5', ['PAGE-R052-Preferences']),
]


def gen_page(route_path: str, frame_id: str, title: str, subtitle: str, icon: str, phase: str, artifacts):
    artifacts_arg = ''
    if artifacts:
        items = ',\n        '.join([f"'{a}'" for a in artifacts])
        artifacts_arg = f'\n      artifacts={{[\n        {items},\n      ]}}'
    safe_subtitle = subtitle.replace("'", "\\'")
    return f"""import {{ StubPage }} from '@/components/dashboard/stub-page';

export const metadata = {{
  title: '{title} · TrainingView',
}};

export default function Page() {{
  return (
    <StubPage
      frameId="{frame_id}"
      title="{title}"
      subtitle="{safe_subtitle}"
      icon="{icon}"
      phase="{phase}"{artifacts_arg}
    />
  );
}}
"""


count = 0
for route, frame, title, subtitle, icon, phase, artifacts in STUBS:
    folder = BASE / route
    folder.mkdir(parents=True, exist_ok=True)
    page_file = folder / 'page.tsx'
    page_file.write_text(gen_page(route, frame, title, subtitle, icon, phase, artifacts), encoding='utf-8')
    count += 1
print(f'OK -> {count} stubs generated under {BASE}')
