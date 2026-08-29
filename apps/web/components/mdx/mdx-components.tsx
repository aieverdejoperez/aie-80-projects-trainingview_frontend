import { Icon } from '@/components/ui/icon';
import { Link } from '@/lib/i18n/link';
import type { MDXComponents } from 'mdx/types';

export const mdxComponents: MDXComponents = {
  h2: (props: any) => {
    // Re-create the ID exactly as in extractToc
    const id = props.children
      ?.toString()
      .replace(/^\d+\.\s*/, '')
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-');
    return (
      <h2
        id={id}
        className="text-balance font-[family-name:var(--font-display)] text-xl font-bold leading-snug text-[color:var(--color-text-strong)] sm:text-2xl lg:text-[28px] mt-8 mb-4 scroll-mt-[104px]"
        {...props}
      />
    );
  },
  p: (props: any) => (
    <p
      className="text-[15px] leading-relaxed text-[var(--color-text)] sm:text-md mb-4"
      {...props}
    />
  ),
  ul: (props: any) => <ul className="flex flex-col gap-3 my-4" {...props} />,
  li: (props: any) => (
    <li className="flex items-start gap-3 text-[15px] leading-relaxed text-[var(--color-text)] sm:text-md">
      <span
        className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-primary)]"
        aria-hidden="true"
      />
      <span className="min-w-0" {...props} />
    </li>
  ),
  strong: (props: any) => (
    <strong className="font-semibold text-[color:var(--color-text-strong)]" {...props} />
  ),
  blockquote: (props: any) => (
    <blockquote
      className="my-6 flex flex-col gap-3 border-l-[3px] border-[var(--color-primary)] py-1 pl-5 sm:pl-7"
      data-component-id="CMP-MDX-Quote"
    >
      <Icon
        name="quote"
        size={22}
        strokeWidth={1.5}
        className="shrink-0 text-[var(--color-border)]"
        aria-hidden="true"
      />
      <div className="font-[family-name:var(--font-display)] text-lg font-semibold leading-snug text-[color:var(--color-text-strong)] sm:text-xl italic">
        {props.children}
      </div>
    </blockquote>
  ),
  img: (props: any) => (
    <figure className="relative my-8 w-full overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={props.src}
        loading="lazy"
        className="w-full object-cover"
        {...props}
        alt={props.alt || ''}
      />
      {props.alt && (
        <figcaption className="block border-t border-[var(--color-border)] bg-[var(--color-surface-muted)] px-4 py-2 text-center text-xs text-[var(--color-text-muted)]">
          {props.alt}
        </figcaption>
      )}
    </figure>
  ),
  a: (props: any) => {
    const href = props.href || '';
    const isInternal = href.startsWith('/') || href.startsWith('#');
    if (isInternal) {
      return (
        <Link
          href={href}
          className="font-medium text-[var(--color-primary)] underline underline-offset-4 hover:text-[var(--color-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:rounded-sm"
          {...props}
        />
      );
    }
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-[var(--color-primary)] underline underline-offset-4 hover:text-[var(--color-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:rounded-sm"
        {...props}
      />
    );
  },
  table: (props: any) => (
    <div className="my-6 w-full overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--color-border)]">
      <table className="w-full text-left text-sm" {...props} />
    </div>
  ),
  th: (props: any) => (
    <th
      className="bg-[var(--color-surface-muted)] px-4 py-3 font-semibold text-[color:var(--color-text-strong)]"
      {...props}
    />
  ),
  td: (props: any) => (
    <td
      className="border-t border-[var(--color-border)] px-4 py-3 text-[var(--color-text)]"
      {...props}
    />
  ),
  pre: (props: any) => (
    <div className="my-6 overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[#0d1117] p-4 text-sm">
      <pre {...props} />
    </div>
  ),
  code: (props: any) => (
    <code
      className="rounded-[var(--radius-sm)] bg-[var(--color-surface-muted)] px-1.5 py-0.5 font-mono text-[0.875em] text-[var(--color-primary)]"
      {...props}
    />
  ),
  h3: (props: any) => (
    <h3
      className="text-balance font-[family-name:var(--font-display)] text-lg font-bold leading-snug text-[color:var(--color-text-strong)] sm:text-xl mt-6 mb-3"
      {...props}
    />
  ),
  h4: (props: any) => (
    <h4
      className="text-balance font-[family-name:var(--font-display)] text-base font-bold leading-snug text-[color:var(--color-text-strong)] sm:text-lg mt-6 mb-3"
      {...props}
    />
  ),
};
