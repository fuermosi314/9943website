'use client';

import { motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { HOME_SKIN_META, type HomeSkin, type HomeTheme } from './HomeAtmosphere';

interface HomeThemeToggleProps {
  theme: HomeTheme;
  skin: HomeSkin;
  onToggle: () => void;
  compact?: boolean;
}

export default function HomeThemeToggle({
  theme,
  skin,
  onToggle,
  compact = false,
}: HomeThemeToggleProps) {
  const isLight = theme === 'light';
  const meta = HOME_SKIN_META[skin];
  const isSky = skin === 'sky-blue';

  return (
    <button
      type="button"
      onClick={onToggle}
      role="switch"
      aria-checked={!isLight}
      aria-label={
        isLight
          ? `切换至${meta.darkFullName}主题`
          : `切换至${meta.lightFullName}主题`
      }
      data-testid="home-theme-toggle"
      className={`group relative inline-flex items-center rounded-full transition-all duration-300 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 ${
        compact ? 'p-1 gap-1.5' : 'p-1 pr-3 gap-2'
      }`}
      style={{
        background: 'var(--home-glass-bg)',
        border: '1px solid var(--home-border-subtle)',
        boxShadow: 'var(--home-glass-shadow)',
      }}
    >
      {/* Sliding track */}
      <span
        className="relative flex items-center w-[48px] h-6 rounded-full p-0.5 transition-colors duration-300 overflow-hidden"
        style={{
          background: isLight
            ? isSky
              ? 'linear-gradient(90deg, rgba(154, 212, 245, 0.56) 0%, rgba(59, 150, 234, 0.24) 100%)'
              : 'linear-gradient(90deg, rgba(168, 200, 196, 0.48) 0%, rgba(110, 147, 124, 0.26) 100%)'
            : isSky
              ? 'linear-gradient(90deg, rgba(11, 22, 36, 0.85) 0%, rgba(44, 96, 152, 0.55) 100%)'
              : 'linear-gradient(90deg, rgba(14, 24, 21, 0.82) 0%, rgba(56, 86, 75, 0.55) 100%)',
        }}
      >
        <motion.span
          layout
          transition={{ type: 'spring', stiffness: 460, damping: 32 }}
          className="relative z-10 w-5 h-5 rounded-full flex items-center justify-center"
          style={{
            marginLeft: isLight ? 0 : 'auto',
            background: isLight
              ? isSky
                ? 'linear-gradient(135deg, #FFFFFF 0%, #E0F2FE 100%)'
                : 'linear-gradient(135deg, #FFFFFF 0%, #E7F1EC 100%)'
              : isSky
                ? 'linear-gradient(135deg, #6EC1F6 0%, #3B96EA 100%)'
                : 'linear-gradient(135deg, #8FB8A8 0%, #6E937C 100%)',
            boxShadow: isLight
              ? '0 2px 6px rgba(26, 43, 60, 0.16), inset 0 1px 0 rgba(255,255,255,1)'
              : '0 0 10px var(--home-pillar-glow), inset 0 1px 0 rgba(255,255,255,0.40)',
          }}
        >
          {isLight ? (
            <Sun
              className="w-3 h-3"
              style={{ color: 'var(--home-accent-ink)' }}
              strokeWidth={2.2}
            />
          ) : (
            <Moon
              className="w-3 h-3"
              style={{ color: 'var(--home-bg)' }}
              strokeWidth={2.2}
            />
          )}
        </motion.span>
      </span>

      {!compact && (
        <span
          className="text-xs font-semibold tracking-wide whitespace-nowrap"
          style={{ color: 'var(--home-text-primary)' }}
          data-testid="home-theme-toggle-label"
        >
          {isLight ? meta.lightLabel : meta.darkLabel}
        </span>
      )}
    </button>
  );
}
