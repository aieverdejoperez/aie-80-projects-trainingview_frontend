import { HomeConMensajes } from '@/components/home/home-con-mensajes';

// PAGE-R007-home-default — Home/Dashboard post-login. Renderiza el container del feature
// home, que cablea GET home/dashboard (MSW en dev). Ruta: /home.
// La landing pública vive en app/(landing)/page.tsx en /.

export default function HomePage() {
  return <HomeConMensajes />;
}
