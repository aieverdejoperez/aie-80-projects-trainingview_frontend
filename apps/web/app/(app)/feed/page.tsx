import { FeedContainer } from '@/features/feed';

export const metadata = {
  title: 'Feed Social · TrainingView',
};

export default function Page() {
  return (
    // 660 px, que es lo que mide la columna del muro en el nodo S1 (`19135:7471`) y por
    // tanto la propia tarjeta de publicacion (`19136:7407`). Estaba en 600 y la tarjeta
    // salia 60 px mas estrecha que en el Figma. Esta ruta no lleva la barra derecha —la
    // monta `/social-training`, que es la que el menu ofrece—, asi que aqui la columna va
    // sola y centrada.
    <div className="mx-auto max-w-[660px] pb-24">
      <FeedContainer />
    </div>
  );
}
