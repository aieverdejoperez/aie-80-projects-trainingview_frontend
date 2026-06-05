import { SessionEditorContainer } from '@/features/planning/sessions';

export const metadata = {
  title: 'Sesiones · TrainingView',
};

// PAGE-R012.C001-session-editor — la ruta `/planning/sesiones` muestra el editor
// SIKU como vista por defecto. La gestión múltiple (listado/biblioteca) vive en
// `/planning/biblioteca` (R011.C020).
export default function Page() {
  return <SessionEditorContainer />;
}
