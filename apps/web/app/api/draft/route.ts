import { getPostBySlug } from '@/lib/data/mdx';
// El registro de rutas es el SSoT (routing-002) y el guard B9 lo hace cumplir: un
// `/blog/...` escrito a mano no aparece en `routes.json`, que es lo que consume el
// backend para los correos, y se queda fuera de cualquier cambio de rutas. Las tres
// hijas del blog ya estan declaradas en `lib/routes/config.ts`.
import { ROUTES } from '@/lib/routes/gen';
import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const secret = searchParams.get('secret');
  const slug = searchParams.get('slug');

  // Verify the secret - in production this should be a secure env variable
  const DRAFT_SECRET = process.env.DRAFT_SECRET || 'trainingview-draft';

  if (secret !== DRAFT_SECRET) {
    return new NextResponse('Invalid token', { status: 401 });
  }

  if (!slug) {
    return new NextResponse('Missing slug', { status: 400 });
  }

  // Check if the post exists (even if it's a draft)
  const post = await getPostBySlug(slug, true);
  if (!post) {
    return new NextResponse('Invalid slug', { status: 404 });
  }

  // Enable Draft Mode by setting the cookie
  const draft = await draftMode();
  draft.enable();

  // Redirect to the path from the fetched post
  redirect(ROUTES.landing.blog.bySlug().replace('[slug]', post.slug));
}
