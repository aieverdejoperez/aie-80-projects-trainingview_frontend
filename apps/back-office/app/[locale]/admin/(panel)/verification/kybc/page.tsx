import { CreateDistributorDrawer } from '@/features/kyc/components/CreateDistributorDrawer';
import { DistributorsTable } from '@/features/kyc/components/DistributorsTable';

export default function KybcPage() {
  return (
    <div className="flex h-full flex-col p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">KYBC (Modelo Mixto)</h1>
          <p className="mt-2 text-[color:var(--color-text-muted)]">
            Gestión de relaciones B2B2C (por ejemplo, Clubes y sus Atletas asignados).
          </p>
        </div>
        <CreateDistributorDrawer />
      </div>

      <div className="mt-6 flex-1 bg-[color:var(--color-surface)] rounded-xl border border-[color:var(--color-border)] p-4 shadow-sm">
        <DistributorsTable />
      </div>
    </div>
  );
}
