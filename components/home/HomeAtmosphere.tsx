'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  getSolarMistTint,
  type SolarAtmosphereSnapshot,
} from './homeSolarAtmosphere';

// Single WebGL2 context lazily loaded on desktop (>=1024px) only; 0 canvas on mobile / power-save / reduced-motion.
const HomeSoftAurora = dynamic(() => import('./HomeSoftAurora'), { ssr: false });

export type HomeTheme = 'light' | 'dark';
export type HomeSkin = 'sky-blue' | 'forest-sage';

export const HOME_SKIN_META: Record<
  HomeSkin,
  {
    name: string;
    lightLabel: string;
    darkLabel: string;
    lightFullName: string;
    darkFullName: string;
    swatchLight: string;
    swatchDark: string;
  }
> = {
  'sky-blue': {
    name: '晴空天蓝',
    lightLabel: '晴空',
    darkLabel: '星夜',
    lightFullName: '晴空天蓝',
    darkFullName: '深海星夜',
    swatchLight: 'linear-gradient(135deg, #EDF6FC 0%, #9AD4F5 55%, #3B96EA 100%)',
    swatchDark: 'linear-gradient(135deg, #0F1B29 0%, #1F3B5C 55%, #5EB4FA 100%)',
  },
  'forest-sage': {
    name: '森氧雾青',
    lightLabel: '森氧',
    darkLabel: '松夜',
    lightFullName: '森氧雾青',
    darkFullName: '深松针青夜色',
    swatchLight: 'linear-gradient(135deg, #EEF3EE 0%, #A8C8C4 55%, #6E937C 100%)',
    swatchDark: 'linear-gradient(135deg, #14201C 0%, #274239 55%, #8FB8A8 100%)',
  },
};

const AURORA_PALETTE: Record<
  HomeSkin,
  Record<
    HomeTheme,
    {
      color1: string;
      color2: string;
      brightness: number;
      opacity: number;
      wrapperOpacity: number;
      fallbackTop: string;
      fallbackMid: string;
      veilTop: string;
      veilBottom: string;
    }
  >
> = {
  'sky-blue': {
    light: {
      color1: '#9AD4F5',
      color2: '#3B96EA',
      brightness: 0.88,
      opacity: 0.44,
      wrapperOpacity: 0.44,
      fallbackTop:
        'radial-gradient(ellipse at center, rgba(154, 212, 245, 0.52) 0%, rgba(154, 212, 245, 0.16) 55%, transparent 78%)',
      fallbackMid:
        'radial-gradient(ellipse at center, rgba(59, 150, 234, 0.18) 0%, rgba(154, 212, 245, 0.08) 54%, transparent 78%)',
      veilTop:
        'radial-gradient(ellipse at center, rgba(255, 255, 255, 0.62) 0%, rgba(154, 212, 245, 0.20) 56%, transparent 78%)',
      veilBottom:
        'radial-gradient(ellipse at center, rgba(154, 212, 245, 0.28) 0%, transparent 74%)',
    },
    dark: {
      color1: '#3A7FC4',
      color2: '#6EC1F6',
      brightness: 0.80,
      opacity: 0.58,
      wrapperOpacity: 0.56,
      fallbackTop:
        'radial-gradient(ellipse at center, rgba(94, 180, 250, 0.20) 0%, rgba(59, 150, 234, 0.06) 55%, transparent 78%)',
      fallbackMid:
        'radial-gradient(ellipse at center, rgba(110, 193, 246, 0.16) 0%, rgba(45, 102, 168, 0.05) 54%, transparent 78%)',
      veilTop:
        'radial-gradient(ellipse at center, rgba(110, 193, 246, 0.10) 0%, transparent 74%)',
      veilBottom:
        'radial-gradient(ellipse at center, rgba(59, 150, 234, 0.10) 0%, transparent 74%)',
    },
  },
  'forest-sage': {
    light: {
      color1: '#A8C8C4',
      color2: '#6E937C',
      brightness: 0.86,
      opacity: 0.48,
      wrapperOpacity: 0.42,
      fallbackTop:
        'radial-gradient(ellipse at center, rgba(168, 200, 196, 0.46) 0%, rgba(168, 200, 196, 0.14) 55%, transparent 78%)',
      fallbackMid:
        'radial-gradient(ellipse at center, rgba(110, 147, 124, 0.22) 0%, rgba(168, 200, 196, 0.08) 54%, transparent 78%)',
      veilTop:
        'radial-gradient(ellipse at center, rgba(255, 255, 255, 0.55) 0%, rgba(168, 200, 196, 0.18) 56%, transparent 78%)',
      veilBottom:
        'radial-gradient(ellipse at center, rgba(168, 200, 196, 0.26) 0%, transparent 74%)',
    },
    dark: {
      color1: '#4E7C6E',
      color2: '#8FB8A8',
      brightness: 0.78,
      opacity: 0.62,
      wrapperOpacity: 0.56,
      fallbackTop:
        'radial-gradient(ellipse at center, rgba(143, 184, 168, 0.20) 0%, rgba(110, 147, 124, 0.06) 55%, transparent 78%)',
      fallbackMid:
        'radial-gradient(ellipse at center, rgba(130, 179, 174, 0.16) 0%, rgba(82, 122, 108, 0.05) 54%, transparent 78%)',
      veilTop:
        'radial-gradient(ellipse at center, rgba(143, 184, 168, 0.10) 0%, transparent 74%)',
      veilBottom:
        'radial-gradient(ellipse at center, rgba(110, 147, 124, 0.10) 0%, transparent 74%)',
    },
  },
};

interface HomeAtmosphereProps {
  theme: HomeTheme;
  skin: HomeSkin;
  downgraded: boolean;
  hydrated: boolean;
  solarSnapshot?: SolarAtmosphereSnapshot | null;
}

export default function HomeAtmosphere({
  theme,
  skin,
  downgraded,
  hydrated,
  solarSnapshot = null,
}: HomeAtmosphereProps) {
  const isLight = theme === 'light';
  const [autoStaticFallback, setAutoStaticFallback] = useState<boolean>(false);

  useEffect(() => {
    const mqNarrow = window.matchMedia?.('(max-width: 1023px)');
    const mqCoarse = window.matchMedia?.('(pointer: coarse)');
    const mqReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');

    const evaluate = () => {
      const belowDesktop =
        window.innerWidth < 1024 || (mqNarrow?.matches ?? false);
      const coarse = mqCoarse?.matches ?? false;
      const reducedMotion = mqReduced?.matches ?? false;
      setAutoStaticFallback(belowDesktop || coarse || reducedMotion);
    };
    evaluate();
    window.addEventListener('resize', evaluate);
    mqNarrow?.addEventListener?.('change', evaluate);
    mqCoarse?.addEventListener?.('change', evaluate);
    mqReduced?.addEventListener?.('change', evaluate);
    return () => {
      window.removeEventListener('resize', evaluate);
      mqNarrow?.removeEventListener?.('change', evaluate);
      mqCoarse?.removeEventListener?.('change', evaluate);
      mqReduced?.removeEventListener?.('change', evaluate);
    };
  }, []);

  const useStaticCss = downgraded || autoStaticFallback;
  const pal = AURORA_PALETTE[skin][theme];

  return (
    <div
      className="home-stage fixed inset-0 pointer-events-none overflow-hidden transition-colors duration-500"
      style={{ zIndex: 0 }}
      aria-hidden="true"
      data-testid="home-atmosphere"
      data-home-skin={hydrated ? skin : undefined}
      data-home-theme={hydrated ? theme : undefined}
      data-home-render={useStaticCss ? 'css-fallback' : 'webgl2'}
    >
      {/* Desktop WebGL2 SoftAurora (<= 1 canvas, ultra-slow breathing drift, zero mouse sway) */}
      {hydrated && !useStaticCss ? (
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-700"
          style={{ opacity: pal.wrapperOpacity }}
        >
          <HomeSoftAurora
            color1={pal.color1}
            color2={pal.color2}
            speed={0.09}
            colorSpeed={0.35}
            scale={1.45}
            noiseFrequency={1.85}
            noiseAmplitude={0.72}
            brightness={pal.brightness}
            bandHeight={isLight ? 0.56 : 0.52}
            bandSpread={isLight ? 1.32 : 1.24}
            tilt={-8}
            spectrum={0.14}
            enableMouseInteraction={false}
            mouseInfluence={0}
            clickPulse={false}
            intro={false}
            lightMode={isLight}
            opacity={pal.opacity}
          />
        </div>
      ) : (
        /* Pure CSS static soft mist fallback for <1024px, power-save mode, or reduced-motion (0 canvas) */
        <>
          <div
            className="home-mist-static absolute -top-24 -left-16 w-[78vw] max-w-[820px] h-[400px] rounded-full blur-[90px] pointer-events-none"
            style={{ background: pal.fallbackTop }}
          />
          <div
            className="home-mist-static absolute top-[22%] -right-20 w-[72vw] max-w-[740px] h-[360px] rounded-full blur-[96px] pointer-events-none"
            style={{ background: pal.fallbackMid }}
          />
        </>
      )}

      {/* Subtle layered mist veil */}
      <div
        className={`${useStaticCss ? 'home-mist-static' : 'home-mist-layer-a'} absolute -top-32 left-[18%] w-[64vw] max-w-[780px] h-[300px] rounded-full blur-[100px] pointer-events-none`}
        style={{ background: pal.veilTop }}
      />
      <div
        className={`${useStaticCss ? 'home-mist-static' : 'home-mist-layer-b'} absolute bottom-[-16%] right-[12%] w-[58vw] max-w-[700px] h-[280px] rounded-full blur-[100px] pointer-events-none`}
        style={{ background: pal.veilBottom }}
      />

      {/* Solar term & time-of-day subtle atmospheric tint whisper (<=6% impact, zero contrast loss) */}
      {solarSnapshot && (
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-700"
          style={{
            background: getSolarMistTint(solarSnapshot, skin, theme),
          }}
          data-solar-term={solarSnapshot.solarTerm}
          data-solar-period={solarSnapshot.periodId}
        />
      )}
    </div>
  );
}
