import { getAllPosts } from '@/lib/data/mdx';

function parseSpanishDate(dateString: string): Date {
  const months: Record<string, string> = {
    enero: 'January',
    febrero: 'February',
    marzo: 'March',
    abril: 'April',
    mayo: 'May',
    junio: 'June',
    julio: 'July',
    agosto: 'August',
    septiembre: 'September',
    octubre: 'October',
    noviembre: 'November',
    diciembre: 'December',
  };

  const parts = dateString.toLowerCase().split(/\s+/);
  if (parts.length >= 3) {
    const day = parts[0];
    const rawMonth = parts[1] as string;
    const month = months[rawMonth] || rawMonth;
    const year = parts[2];
    return new Date(`${month} ${day}, ${year}`);
  }
  return new Date(dateString);
}

export async function GET() {
  const posts = await getAllPosts();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://trainingview.es';

  const items = posts
    .map((post) => {
      const pubDate = parseSpanishDate(post.date);
      const pubDateStr = Number.isNaN(pubDate.getTime())
        ? new Date().toUTCString()
        : pubDate.toUTCString();

      return `    <item>
      <title><![CDATA[${post.title}]]></title>
      <link>${siteUrl}/blog/${post.slug}</link>
      <guid>${siteUrl}/blog/${post.slug}</guid>
      <pubDate>${pubDateStr}</pubDate>
      <description><![CDATA[${post.excerpt}]]></description>
      ${post.author ? `<author>${post.author}</author>` : ''}
    </item>`;
    })
    .join('\n');

  const rssFeed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>TrainingView Blog</title>
    <link>${siteUrl}/blog</link>
    <description>Artículos y noticias sobre TrainingView</description>
    <language>es</language>
    <atom:link href="${siteUrl}/feed.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

  return new Response(rssFeed, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate',
    },
  });
}
