export interface Author {
  slug: string;
  name: string;
  bio: string;
  avatarUrl?: string;
}

export const AUTHORS: Author[] = [
  {
    slug: 'laurent',
    name: 'Laurent',
    bio: 'UX/UI Designer. Entusiasta del deporte y la tecnología.',
  },
  {
    slug: 'maria-perez',
    name: 'María Pérez',
    bio: 'Entrenadora certificada y especialista en biomecánica.',
  },
  {
    slug: 'carlos-gomez',
    name: 'Carlos Gómez',
    bio: 'Desarrollador de software y aficionado al triatlón.',
  },
];
