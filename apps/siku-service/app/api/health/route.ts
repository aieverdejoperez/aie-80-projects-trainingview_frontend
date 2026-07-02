// Railway health check target for apps/siku-service.

export function GET(): Response {
  return Response.json({ status: 'ok' });
}
