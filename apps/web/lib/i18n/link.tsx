'use client';

import NextLink from 'next/link';
import type { ComponentProps } from 'react';
import { useLocalizedHref } from './navigation';

// <Link> localizado: drop-in de next/link que antepone el prefijo de locale
// activo a los hrefs internos. Reemplaza `import Link from 'next/link'` por
// `import { Link } from '@/lib/i18n/link'` y los href="/login" pasan a apuntar
// a /es/login (o el locale activo) sin redirect extra. TV-468.
//
// No toca: enlaces externos (http://, //), anclas (#), tel:/mailto:.

type NextLinkProps = ComponentProps<typeof NextLink>;

function isInternalPath(value: string): boolean {
  return value.startsWith('/') && !value.startsWith('//');
}

export function Link({ href, ...props }: NextLinkProps) {
  const localize = useLocalizedHref();

  let localizedHrefValue: NextLinkProps['href'] = href;
  if (typeof href === 'string') {
    if (isInternalPath(href)) localizedHrefValue = localize(href);
  } else if (href && typeof href === 'object' && typeof href.pathname === 'string') {
    if (isInternalPath(href.pathname)) {
      localizedHrefValue = { ...href, pathname: localize(href.pathname) };
    }
  }

  return <NextLink href={localizedHrefValue} {...props} />;
}

export type { NextLinkProps as LinkProps };
