import type { BlogPost } from '@/lib/data/blog';

export function BlogHubSchema({
  posts,
  categoryLabel,
}: { posts: BlogPost[]; categoryLabel: string }) {
  const siteUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://trainingview.es';
  const url =
    categoryLabel === 'Todos'
      ? `${siteUrl}/blog`
      : `${siteUrl}/blog/category/${categoryLabel.toLowerCase().replace(/\s+/g, '-')}`;

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${url}#collection`,
    url: url,
    name:
      categoryLabel === 'Todos'
        ? 'Blog TrainingView'
        : `Artículos sobre ${categoryLabel} | TrainingView`,
    description:
      'Conocimiento deportivo aplicado. Plantillas, casos, periodización, producto e industria.',
    isPartOf: {
      '@type': 'WebSite',
      '@id': `${siteUrl}#website`,
    },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: posts.map((post, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${siteUrl}/blog/${post.slug}`,
      })),
    },
  };

  return (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: Valid for ld+json
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema)
          .replace(/</g, '\\u003c')
          .replace(/\\u003c\//g, '\\u003c\\/'),
      }}
    />
  );
}
