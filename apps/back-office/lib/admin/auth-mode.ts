export function isMockAdminApi(): boolean {
  return process.env.NEXT_PUBLIC_MOCK_API === 'true';
}
