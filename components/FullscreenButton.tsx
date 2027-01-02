'use client';

import { useState, useEffect } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';

interface FullscreenButtonProps {
  className?: string;
  showHint?: boolean;
  /** 保留向后兼容签名，现已统一自适应全站双主题 CSS 变量 */
  variant?: 'dark' | 'light';
}

export default function FullscreenButton({
  className = '',
  showHint = false,
}: FullscreenButtonProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showTip, setShowTip] = useState(showHint);

  useEffect(() => {
    const handleChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleChange);
    return () => document.removeEventListener('fullscreenchange', handleChange);
  }, []);

  useEffect(() => {
    if (showTip) {
      const timer = setTimeout(() => setShowTip(false), 5000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [showTip]);

  const toggle = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className={`relative inline-flex items-center shrink-0 ${className}`}>
      <button
        type="button"
        onClick={toggle}
        data-testid="tool-fullscreen-button"
        className="flex items-center justify-center w-9 h-9 rounded-full transition-all duration-150 cursor-pointer"
        style={{
          backgroundColor: 'var(--home-input-bg)',
          border: '1px solid var(--home-border-subtle)',
          color: 'var(--home-text-secondary)',
        }}
        title={isFullscreen ? '退出全屏' : '全屏'}
        aria-label={isFullscreen ? '退出全屏' : '全屏'}
      >
        {isFullscreen ? (
          <Minimize2
            className="w-4 h-4"
            style={{ color: 'var(--home-accent-ink)' }}
            strokeWidth={2}
          />
        ) : (
          <Maximize2 className="w-4 h-4" strokeWidth={2} />
        )}
      </button>
      {showTip && (
        <span
          className="site-glass-surface absolute top-full right-0 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 mt-2 whitespace-nowrap text-xs font-medium px-2.5 py-1 rounded-full pointer-events-none"
          style={{ color: 'var(--home-accent-ink)' }}
        >
          建议全屏体验
        </span>
      )}
    </div>
  );
}
