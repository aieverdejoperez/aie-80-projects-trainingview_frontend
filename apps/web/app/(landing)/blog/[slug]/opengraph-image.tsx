import { ImageResponse } from 'next/og';
import { getPostBySlug } from '@/lib/data/mdx';

export const runtime = 'edge';

// Image metadata
export const alt = 'Blog TrainingView';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    return new Response('Not found', { status: 404 });
  }

  // Si tiene portada explícita, idealmente devolveríamos esa. 
  // Pero aquí generaremos siempre una genérica premium de marca para unificar estilo.

  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-start',
          backgroundColor: '#0a0a0a',
          backgroundImage: 'radial-gradient(circle at 25px 25px, #333 2%, transparent 0%), radial-gradient(circle at 75px 75px, #333 2%, transparent 0%)',
          backgroundSize: '100px 100px',
          padding: '80px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            height: '100%',
          }}
        >
          {/* Top category label */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <span
              style={{
                backgroundColor: '#D1FF36', // var(--color-primary)
                color: '#000000',
                padding: '10px 20px',
                borderRadius: '8px',
                fontSize: '24px',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              {post.categoryLabel}
            </span>
            <span
              style={{
                marginLeft: '24px',
                fontSize: '28px',
                color: '#888888',
                fontWeight: 600,
              }}
            >
              · {post.readMin} min lectura
            </span>
          </div>

          {/* Title */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '24px',
            }}
          >
            <h1
              style={{
                fontSize: '76px',
                fontWeight: 900,
                color: '#ffffff',
                lineHeight: 1.1,
                letterSpacing: '-0.02em',
                margin: 0,
                fontFamily: 'sans-serif', // In real prod, load a custom font via fetch
              }}
            >
              {post.title}
            </h1>
            <p
              style={{
                fontSize: '32px',
                color: '#a3a3a3',
                lineHeight: 1.4,
                margin: 0,
                maxWidth: '90%',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {post.excerpt}
            </p>
          </div>

          {/* Footer - Branding */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              borderTop: '2px solid #333333',
              paddingTop: '40px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span
                style={{
                  fontSize: '32px',
                  fontWeight: 600,
                  color: '#ffffff',
                }}
              >
                {post.author}
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <span
                style={{
                  fontSize: '40px',
                  fontWeight: 900,
                  color: '#ffffff',
                  letterSpacing: '-0.05em',
                }}
              >
                Training<span style={{ color: '#D1FF36' }}>View</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
