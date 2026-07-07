import { AdminMagicLinkVerifyPage } from '@/components/admin/admin-magic-link-verify-page';

export default function MagicLinkVerifyRoute({ params }: { params: { token: string } }) {
  return <AdminMagicLinkVerifyPage token={params.token} />;
}
