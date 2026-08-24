import { KycUsersTable } from '@/features/kyc/components/KycUsersTable';

export default function KycPage() {
  return (
    <div className="flex h-full flex-col p-6">
      <h1 className="text-2xl font-bold">KYC (Usuarios Finales)</h1>
      <p className="mt-2 text-[color:var(--color-text-muted)]">
        Gestión de datos de verificación para usuarios finales (Atletas, Entrenadores).
      </p>

      <div className="mt-6 flex-1 bg-[color:var(--color-surface)] rounded-xl border border-[color:var(--color-border)] p-4 shadow-sm">
        <KycUsersTable />
      </div>
    </div>
  );
}
