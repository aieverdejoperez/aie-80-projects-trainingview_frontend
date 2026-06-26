// Reutiliza hooks de @tv/data — el mismo que usa apps/web.
import { useCurrentUser } from '@tv/data/auth';
import { useSessions } from '@tv/data/planning';

export function PlanningPage() {
  const { data: user } = useCurrentUser();
  const { data: sessions, isLoading } = useSessions(user?.id ?? '');

  if (isLoading) return <p>Cargando sesiones…</p>;

  return (
    <div>
      <h1>Planning</h1>
      <ul>
        {sessions?.map((s) => (
          <li key={s.id}>
            {s.date} — {s.title}
          </li>
        ))}
      </ul>
    </div>
  );
}
