import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { cache } from 'react';
import { z } from 'zod';
import { BLOG_CATEGORIES, type BlogCategory, type BlogPost } from './blog';

const FrontmatterSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  excerpt: z.string().min(1, 'Excerpt is required'),
  author: z.string().min(1, 'Author is required'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (e.g. 2026-04-18)'),
  category: z.string(),
  featured: z.boolean().optional(),
  published: z.boolean().default(true),
});

const CONTENT_DIR = path.join(process.cwd(), 'content', 'blog');

const SLUGS_CON_PORTADA = new Set([
  'siku-vs-chatgpt',
  'plantillas-siku-triatlon',
  'bloque-base-half-ironman',
  'train-link-reviews',
  'club-nautico-levante-caso',
  'sport-tech-2026',
  'conecta-garmin-90s',
]);

function calculateReadMin(content: string): number {
  const palabras = content.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(palabras / 200));
}

function getCategoryLabel(categoryId: string): string {
  return BLOG_CATEGORIES.find((c) => c.id === categoryId)?.label ?? categoryId;
}

function extractToc(content: string): ReadonlyArray<{ id: string; label: string }> {
  const headingRegex = /^##\s+(.+)$/gm;
  const toc: { id: string; label: string }[] = [];

  for (const match of content.matchAll(headingRegex)) {
    const label = match[1] || '';
    // Create a simple slug/id from the heading
    const id = label
      .replace(/^\d+\.\s*/, '')
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-');
    toc.push({ id, label });
  }
  return toc;
}

export interface MDXBlogPost extends BlogPost {
  toc: ReadonlyArray<{ id: string; label: string }>;
}

export const getPostBySlug = cache(
  async (slug: string, includeDrafts = false): Promise<MDXBlogPost | null> => {
    try {
      // Evitar Path Traversal (ej. ../../etc/passwd)
      const sanitizedSlug = path.normalize(slug).replace(/^(\.\.(\/|\\|$))+/, '');
      const fullPath = path.join(CONTENT_DIR, `${sanitizedSlug}.mdx`);

      // Asegurar que resolvió dentro del directorio previsto
      if (!fullPath.startsWith(CONTENT_DIR)) {
        return null;
      }

      const fileContents = fs.readFileSync(fullPath, 'utf8');

      const rawData = matter(fileContents);
      const data = FrontmatterSchema.parse(rawData.data);
      const content = rawData.content;

      if (data.published === false && !includeDrafts) {
        return null;
      }

      const categoryLabel = getCategoryLabel(data.category) || data.category;
      const readMin = calculateReadMin(content);
      const coverSrc = SLUGS_CON_PORTADA.has(slug) ? `/blog/${slug}.png` : undefined;
      const toc = extractToc(content);

      return {
        slug,
        category: data.category as Exclude<BlogCategory, 'all'>,
        categoryLabel: categoryLabel as string,
        title: data.title,
        excerpt: data.excerpt,
        author: data.author,
        date: data.date,
        featured: data.featured === true,
        published: data.published,
        readMin,
        coverSrc,
        content,
        toc,
      };
    } catch (error: any) {
      if (error.code === 'ENOENT') {
        return null;
      }
      console.error(
        `[MDX Validation Error] Failed to parse MDX for ${slug}:`,
        error.message ?? error,
      );
      throw error;
    }
  },
);

export const getAllPosts = cache(async (includeDrafts = false): Promise<MDXBlogPost[]> => {
  if (!fs.existsSync(CONTENT_DIR)) {
    return [];
  }
  const files = fs.readdirSync(CONTENT_DIR);
  const posts: MDXBlogPost[] = [];

  for (const file of files) {
    if (file.endsWith('.mdx')) {
      const slug = file.replace(/\.mdx$/, '');
      const post = await getPostBySlug(slug, includeDrafts);
      if (post) {
        posts.push(post);
      }
    }
  }

  // Sort posts by date descending
  return posts.sort((a, b) => (new Date(a.date) < new Date(b.date) ? 1 : -1));
});

export async function getFeaturedPost(): Promise<MDXBlogPost | null> {
  const posts = await getAllPosts();
  return posts.find((p) => p.featured) ?? posts[0] ?? null;
}

export async function getRegularPosts(): Promise<MDXBlogPost[]> {
  const posts = await getAllPosts();
  return posts.filter((p) => !p.featured);
}
