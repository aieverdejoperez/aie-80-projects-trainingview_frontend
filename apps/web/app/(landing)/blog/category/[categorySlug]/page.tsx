import { BLOG_CATEGORIES, type BlogCategory } from '@/lib/data/blog';
import { getFeaturedPost, getRegularPosts } from '@/lib/data/mdx';
import { BlogHubView } from '../../blog-hub-view';
import { notFound } from 'next/navigation';

export function generateStaticParams() {
  return BLOG_CATEGORIES.filter((c) => c.id !== 'all').map((c) => ({
    categorySlug: c.id,
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ categorySlug: string }> }) {
  const { categorySlug } = await params;
  const category = BLOG_CATEGORIES.find((c) => c.id === categorySlug);
  
  if (!category || category.id === 'all') return {};

  return {
    title: `Blog: ${category.label} | TrainingView`,
    description: `Artículos y conocimiento aplicado sobre ${category.label.toLowerCase()} en TrainingView.`,
  };
}

export default async function BlogCategoryPage({ params }: { params: Promise<{ categorySlug: string }> }) {
  const { categorySlug } = await params;
  
  const category = BLOG_CATEGORIES.find((c) => c.id === categorySlug);
  if (!category || category.id === 'all') {
    notFound();
  }

  const [featuredPost, regularPosts] = await Promise.all([
    getFeaturedPost(),
    getRegularPosts(),
  ]);

  return (
    <BlogHubView
      posts={regularPosts}
      featuredPost={featuredPost}
      currentCategory={category.id as BlogCategory}
    />
  );
}
