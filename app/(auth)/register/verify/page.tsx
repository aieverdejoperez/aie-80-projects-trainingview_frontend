import { RegisterStep2 } from '@/components/auth/register-step2';

export const metadata = {
  title: 'Verifica tu email · TrainingView',
  description: 'Introduce el código de 6 dígitos que te hemos enviado por email.',
};

// PAGE-R002.C007-register-verify-email — Step 2 del flujo de registro nuevo.
// Sustituye R01.C08 wrapped en AuthCard 480px por el split-screen consistente con R002.
// Mock: cualquier código != "000000" valida; en backend real expects 6-digit code emitido por email.
export default function RegisterVerifyPage() {
  return <RegisterStep2 />;
}
