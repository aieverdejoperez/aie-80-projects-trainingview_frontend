import { notFound } from 'next/navigation';
import { getRegularPosts, getFeaturedPost } from '@/lib/data/mdx';
import { AUTHORS } from '@/lib/data/authors';
import { BlogHubView } from '../../blog-hub-view';

export async function generateStaticParams() {
  return AUTHORS.map((author) => ({
    authorSlug: author.slug,
  }));
}

export async function generateMetadata({ params }: { params: { authorSlug: string } }) {
  const author = AUTHORS.find((a) => a.slug === params.authorSlug);
  if (!author) {
    return { title: 'Autor no encontrado | TrainingView' };
  }
  return {
    title: `Artículos de ${author.name} | TrainingView`,
    description: author.bio,
  };
}

export default async function AuthorBlogPage({
  params,
}: {
  params: { authorSlug: string };
}) {
  const authorSlug = params.authorSlug;
  const author = AUTHORS.find((a) => a.slug === authorSlug);
  if (!author) {
    notFound();
  }
  
  const allPosts = await getRegularPosts();
  const featured = await getFeaturedPost();
  
  const allAvailablePosts = [...(featured ? [featured] : []), ...allPosts];
  
  // Remove duplicates just in case featured is also in regular posts
  const uniquePosts = Array.from(new Map(allAvailablePosts.map(p => [p.slug, p])).values());

  const postsByAuthor = uniquePosts.filter(
    (post) => 
      post.author.toLowerCase() === author.name.toLowerCase() || 
      post.author.toLowerCase() === author.slug.toLowerCase()
  );

  return (
    <BlogHubView 
      posts={postsByAuthor} 
      featuredPost={null} 
      currentCategory="all" 
      />
  );
}
