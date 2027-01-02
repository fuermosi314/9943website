'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { ChevronLeft } from 'lucide-react';
import { dispatchBackFade } from './CardTransitionOverlay';

interface BackButtonProps {
  /** 所属分类 ID，用于回跳 /?category=<category>；如 /feedback 等非分类页可不传并配合 fallbackHref */
  category?: string;
  /** 当未传 category 且无 ?from= 参数时的回退链接，默认 '/' */
  fallbackHref?: string;
  className?: string;
}

function BackButtonInner({
  category,
  fallbackHref = '/',
  className = '',
}: BackButtonProps) {
  const searchParams = useSearchParams();
  const from = searchParams.get('from');
  const backUrl =
    from === 'search'
      ? '/?from=search'
      : from === 'favorites' || from === 'history'
        ? `/?category=${from}`
        : category
          ? `/?category=${category}`
          : fallbackHref;

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const isPlainLeftClick =
      e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
    if (!isPlainLeftClick) return;

    const reduced =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
    if (reduced) {
      return;
    }

    e.preventDefault();
    dispatchBackFade({ targetUrl: backUrl });
  };

  return (
    <Link
      href={backUrl}
      onClick={handleClick}
      data-testid="tool-back-button"
      className={`group inline-flex items-center gap-1 h-9 px-3 rounded-full text-xs sm:text-sm font-medium transition-all duration-150 shrink-0 ${className}`}
      style={{
        backgroundColor: 'var(--home-input-bg)',
        border: '1px solid var(--home-border-subtle)',
        color: 'var(--home-text-primary)',
      }}
    >
      <ChevronLeft
        className="w-4 h-4 -ml-0.5 transition-transform duration-150 group-hover:-translate-x-0.5"
        style={{ color: 'var(--home-accent-ink)' }}
        strokeWidth={2.2}
      />
      <span>返回</span>
    </Link>
  );
}

export default function BackButton(props: BackButtonProps) {
  return (
    <Suspense
      fallback={
        <div
          className="h-9 w-[70px] rounded-full shrink-0"
          style={{ backgroundColor: 'var(--home-chip-muted-bg)' }}
        />
      }
    >
      <BackButtonInner {...props} />
    </Suspense>
  );
}
