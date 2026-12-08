import { useEffect, useRef } from 'react';

interface MathContentProps {
  html: string;
  dropCap?: boolean;
  dir?: 'ltr' | 'rtl';
  lang?: string;
  className?: string;
}

export function MathContent({
  html,
  dropCap = true,
  dir = 'ltr',
  lang,
  className = '',
}: MathContentProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      // 1. Handle Copy TeX button on display equations
      const copyBtn = target.closest<HTMLButtonElement>('[data-copy-tex]');
      if (copyBtn) {
        const encoded = copyBtn.getAttribute('data-copy-tex');
        if (encoded) {
          const tex = decodeURIComponent(encoded);
          navigator.clipboard?.writeText(tex).then(() => {
            const original = copyBtn.textContent;
            copyBtn.textContent = 'Copied';
            window.setTimeout(() => {
              copyBtn.textContent = original || 'Copy TeX';
            }, 1400);
          });
        }
        return;
      }

      // 2. Intercept internal document anchors (#eq-..., #fn-..., #fnref-...)
      // so hash-routing (#/post/slug) is preserved while smoothly scrolling
      const anchor = target.closest<HTMLAnchorElement>('a[href^="#"]');
      if (anchor) {
        const href = anchor.getAttribute('href') || '';
        if (href.startsWith('#') && !href.startsWith('#/')) {
          const elId = href.slice(1);
          const el = document.getElementById(elId);
          if (el) {
            e.preventDefault();
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      }
    };

    root.addEventListener('click', handleClick);
    return () => root.removeEventListener('click', handleClick);
  }, [html]);

  return (
    <div
      ref={containerRef}
      dir={dir}
      lang={lang}
      className={`latex-prose ${dropCap && dir !== 'rtl' ? 'drop-cap' : ''} ${dir === 'rtl' ? 'font-persian' : ''} ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
