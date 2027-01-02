import type { HomeSkin, HomeTheme } from './HomeAtmosphere';

export type DayPeriodId = 'dawn' | 'day' | 'dusk' | 'night';

export interface SolarAtmosphereSnapshot {
  solarTerm: string;
  seasonTone: 'spring' | 'summer' | 'autumn' | 'winter';
  periodId: DayPeriodId;
  periodLabel: string;
  footerLine: string;
}

// 二十四节气公历近似交节日期（按月日升序排列，零外部依赖）
const SOLAR_TERMS: ReadonlyArray<{
  month: number;
  day: number;
  name: string;
  season: 'spring' | 'summer' | 'autumn' | 'winter';
}> = [
  { month: 1, day: 5, name: '小寒', season: 'winter' },
  { month: 1, day: 20, name: '大寒', season: 'winter' },
  { month: 2, day: 4, name: '立春', season: 'spring' },
  { month: 2, day: 19, name: '雨水', season: 'spring' },
  { month: 3, day: 5, name: '惊蛰', season: 'spring' },
  { month: 3, day: 20, name: '春分', season: 'spring' },
  { month: 4, day: 4, name: '清明', season: 'spring' },
  { month: 4, day: 20, name: '谷雨', season: 'spring' },
  { month: 5, day: 5, name: '立夏', season: 'summer' },
  { month: 5, day: 21, name: '小满', season: 'summer' },
  { month: 6, day: 5, name: '芒种', season: 'summer' },
  { month: 6, day: 21, name: '夏至', season: 'summer' },
  { month: 7, day: 7, name: '小暑', season: 'summer' },
  { month: 7, day: 22, name: '大暑', season: 'summer' },
  { month: 8, day: 7, name: '立秋', season: 'autumn' },
  { month: 8, day: 23, name: '处暑', season: 'autumn' },
  { month: 9, day: 7, name: '白露', season: 'autumn' },
  { month: 9, day: 23, name: '秋分', season: 'autumn' },
  { month: 10, day: 8, name: '寒露', season: 'autumn' },
  { month: 10, day: 23, name: '霜降', season: 'autumn' },
  { month: 11, day: 7, name: '立冬', season: 'winter' },
  { month: 11, day: 22, name: '小雪', season: 'winter' },
  { month: 12, day: 7, name: '大雪', season: 'winter' },
  { month: 12, day: 21, name: '冬至', season: 'winter' },
];

export function computeSolarAtmosphere(now: Date = new Date()): SolarAtmosphereSnapshot {
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const hour = now.getHours();

  let currentTerm = SOLAR_TERMS[SOLAR_TERMS.length - 1];
  for (const term of SOLAR_TERMS) {
    if (month > term.month || (month === term.month && day >= term.day)) {
      currentTerm = term;
    } else {
      break;
    }
  }

  let periodId: DayPeriodId;
  let periodLabel: string;
  if (hour >= 5 && hour < 9) {
    periodId = 'dawn';
    periodLabel = '晨光';
  } else if (hour >= 9 && hour < 17) {
    periodId = 'day';
    periodLabel = '晴昼';
  } else if (hour >= 17 && hour < 20) {
    periodId = 'dusk';
    periodLabel = '暮色';
  } else {
    periodId = 'night';
    periodLabel = '静夜';
  }

  return {
    solarTerm: currentTerm.name,
    seasonTone: currentTerm.season,
    periodId,
    periodLabel,
    footerLine: `今日 · ${currentTerm.name} · ${periodLabel}`,
  };
}

/**
 * 返回叠加在背景雾层上的极微弱氛围色偏（<= 6% 透明度，绝对不降低正文对比度）
 */
export function getSolarMistTint(
  snapshot: SolarAtmosphereSnapshot,
  skin: HomeSkin,
  theme: HomeTheme
): string {
  const isLight = theme === 'light';
  const isSky = skin === 'sky-blue';

  if (snapshot.periodId === 'dawn') {
    return isLight
      ? 'radial-gradient(ellipse 75% 48% at 78% 12%, rgba(254, 215, 170, 0.14) 0%, transparent 72%)'
      : 'radial-gradient(ellipse 75% 48% at 78% 12%, rgba(186, 230, 253, 0.06) 0%, transparent 72%)';
  }

  if (snapshot.periodId === 'dusk') {
    return isLight
      ? isSky
        ? 'radial-gradient(ellipse 72% 46% at 82% 16%, rgba(196, 181, 253, 0.12) 0%, transparent 74%)'
        : 'radial-gradient(ellipse 72% 46% at 82% 16%, rgba(214, 211, 184, 0.13) 0%, transparent 74%)'
      : 'radial-gradient(ellipse 72% 46% at 82% 16%, rgba(147, 197, 253, 0.06) 0%, transparent 74%)';
  }

  if (snapshot.periodId === 'night') {
    return isLight
      ? 'radial-gradient(ellipse 76% 48% at 24% 12%, rgba(147, 197, 253, 0.10) 0%, transparent 72%)'
      : 'radial-gradient(ellipse 76% 48% at 24% 12%, rgba(94, 180, 250, 0.05) 0%, transparent 72%)';
  }

  if (snapshot.seasonTone === 'winter') {
    return isLight
      ? 'radial-gradient(ellipse 70% 45% at 50% 6%, rgba(186, 230, 253, 0.14) 0%, transparent 72%)'
      : 'radial-gradient(ellipse 70% 45% at 50% 6%, rgba(125, 211, 252, 0.05) 0%, transparent 72%)';
  }
  if (snapshot.seasonTone === 'autumn') {
    return isLight
      ? 'radial-gradient(ellipse 70% 45% at 50% 6%, rgba(233, 218, 193, 0.12) 0%, transparent 72%)'
      : 'radial-gradient(ellipse 70% 45% at 50% 6%, rgba(143, 184, 168, 0.05) 0%, transparent 72%)';
  }
  return isLight
    ? 'radial-gradient(ellipse 70% 45% at 50% 6%, rgba(167, 243, 208, 0.10) 0%, transparent 72%)'
    : 'radial-gradient(ellipse 70% 45% at 50% 6%, rgba(110, 193, 246, 0.05) 0%, transparent 72%)';
}
