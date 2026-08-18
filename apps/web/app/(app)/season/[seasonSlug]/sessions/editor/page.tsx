import { SessionEditorContainer } from '@/features/planning/sessions';

export const metadata = {
  title: 'Editor sesión · SIKU · TrainingView',
};

// El editor edita una sesión CONCRETA: el id viaja como query param (`?id=…`), tal
// y como declara el registro de rutas (lib/routes/config.ts · params: ['id']). Sin
// id el editor abre en local, sin recurso que cargar ni guardar: el alta la hace la
// pantalla de sesiones con POST training-sessions y navega aquí con el id del 201.
export default async function Page({
  searchParams,
}: { searchParams: Promise<{ id?: string | string[] }> }) {
  const { id } = await searchParams;
  const sessionId = Array.isArray(id) ? id[0] : id;
  return <SessionEditorContainer sessionId={sessionId} />;
}
