import React, { Suspense, useEffect, useRef, useState } from 'react';

export interface DeferredSectionProps {
  /** Section anchor ID (kept on placeholder until inner section mounts, preventing duplicate IDs) */
  id?: string;
  /** Minimum placeholder height in pixels to prevent layout shift and preserve anchor scroll targets */
  minHeight?: number;
  /** IntersectionObserver rootMargin to begin loading slightly before entering the viewport */
  rootMargin?: string;
  /** Content to render once the section approaches or enters the viewport */
  children: React.ReactNode;
}

function matchesCurrentHash(id?: string): boolean {
  if (!id || typeof window === 'undefined') return false;
  return window.location.hash === `#${id}`;
}

/**
 * Viewport-gated section wrapper.
 * Defers mounting (and lazy chunk fetching / data queries) of below-the-fold sections
 * until they approach the viewport, while preserving scroll targets and using CSS
 * `content-visibility: auto` to skip off-screen layout and paint work.
 */
export const DeferredSection: React.FC<DeferredSectionProps> = ({
  id,
  minHeight = 600,
  rootMargin = '300px 0px',
  children,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [shouldRender, setShouldRender] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    if (typeof IntersectionObserver === 'undefined') return true;
    return matchesCurrentHash(id);
  });

  useEffect(() => {
    if (shouldRender) return;

    const handleHashChange = () => {
      if (matchesCurrentHash(id)) {
        setShouldRender(true);
      }
    };

    window.addEventListener('hashchange', handleHashChange);

    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      return () => {
        window.removeEventListener('hashchange', handleHashChange);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShouldRender(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, [id, rootMargin, shouldRender]);

  const fallback = (
    <div
      style={{ minHeight: `${minHeight}px` }}
      className="w-full"
      aria-hidden="true"
    />
  );

  return (
    <div
      ref={containerRef}
      id={shouldRender ? undefined : id}
      style={{
        minHeight: shouldRender ? undefined : `${minHeight}px`,
        contentVisibility: 'auto',
        containIntrinsicSize: `auto ${minHeight}px`,
      }}
      className="w-full"
    >
      {shouldRender ? (
        <Suspense fallback={fallback}>{children}</Suspense>
      ) : (
        fallback
      )}
    </div>
  );
};
