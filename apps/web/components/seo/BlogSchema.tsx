import { type MDXBlogPost } from '@/lib/data/mdx';

export function BlogSchema({ post }: { post: MDXBlogPost }) {
  const siteUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://trainingview.es';
  const postUrl = `${siteUrl}/blog/${post.slug}`;
  const authorSlug = post.author.toLowerCase().replace(/\s+/g, '-');

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${postUrl}#article`,
        headline: post.title,
        description: post.excerpt,
        datePublished: post.date,
        dateModified: post.date,
        author: { '@id': `${siteUrl}/author/${authorSlug}#person` },
        publisher: { '@id': `${siteUrl}#organization` },
        ...(post.coverSrc ? { image: { '@id': `${postUrl}#primaryimage` } } : {}),
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': postUrl,
        },
      },
      {
        '@type': 'Person',
        '@id': `${siteUrl}/author/${authorSlug}#person`,
        name: post.author,
        url: `${siteUrl}/author/${authorSlug}`,
      },
      {
        '@type': 'Organization',
        '@id': `${siteUrl}#organization`,
        name: 'TrainingView',
        url: siteUrl,
        logo: {
          '@type': 'ImageObject',
          url: `${siteUrl}/logo.png`,
          width: 600,
          height: 60,
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${postUrl}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: siteUrl,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Blog',
            item: `${siteUrl}/blog`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: post.title,
            item: postUrl,
          },
        ],
      },
      ...(post.coverSrc
        ? [
            {
              '@type': 'ImageObject',
              '@id': `${postUrl}#primaryimage`,
              url: `${siteUrl}${post.coverSrc}`,
              width: 1200,
              height: 630,
              caption: post.title,
            },
          ]
        : []),
    ],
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
