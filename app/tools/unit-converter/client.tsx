'use client';

import { useState, useMemo } from 'react';
import { ArrowDown, ArrowLeftRight, Ruler } from 'lucide-react';
import ToolShell from '@/components/ToolShell';
import { useToolHistory } from '@/lib/useToolHistory';

type Category = 'length' | 'weight' | 'temperature' | 'area' | 'volume' | 'time';

interface UnitInfo {
  id: string;
  name: string;
  factor: number;
}

interface CategoryInfo {
  id: Category;
  name: string;
  icon: string;
  units: UnitInfo[];
  baseUnit: string;
}

const categories: CategoryInfo[] = [
  {
    id: 'length',
    name: '长度',
    icon: '📐',
    baseUnit: '米',
    units: [
      { id: 'm', name: '米', factor: 1 },
      { id: 'km', name: '千米', factor: 1000 },
      { id: 'cm', name: '厘米', factor: 0.01 },
      { id: 'mm', name: '毫米', factor: 0.001 },
      { id: 'mi', name: '英里', factor: 1609.344 },
      { id: 'yd', name: '码', factor: 0.9144 },
      { id: 'ft', name: '英尺', factor: 0.3048 },
      { id: 'in', name: '英寸', factor: 0.0254 },
    ],
  },
  {
    id: 'weight',
    name: '重量',
    icon: '⚖️',
    baseUnit: '千克',
    units: [
      { id: 'kg', name: '千克', factor: 1 },
      { id: 'g', name: '克', factor: 0.001 },
      { id: 'mg', name: '毫克', factor: 0.000001 },
      { id: 't', name: '吨', factor: 1000 },
      { id: 'lb', name: '磅', factor: 0.45359237 },
      { id: 'oz', name: '盎司', factor: 0.028349523125 },
    ],
  },
  {
    id: 'temperature',
    name: '温度',
    icon: '🌡️',
    baseUnit: '摄氏度',
    units: [
      { id: 'c', name: '摄氏度', factor: NaN },
      { id: 'f', name: '华氏度', factor: NaN },
      { id: 'k', name: '开尔文', factor: NaN },
    ],
  },
  {
    id: 'area',
    name: '面积',
    icon: '📏',
    baseUnit: '平方米',
    units: [
      { id: 'm2', name: '平方米', factor: 1 },
      { id: 'km2', name: '平方千米', factor: 1e6 },
      { id: 'ha', name: '公顷', factor: 10000 },
      { id: 'ft2', name: '平方英尺', factor: 0.09290304 },
      { id: 'ac', name: '英亩', factor: 4046.8564224 },
    ],
  },
  {
    id: 'volume',
    name: '体积',
    icon: '🧪',
    baseUnit: '升',
    units: [
      { id: 'l', name: '升', factor: 1 },
      { id: 'ml', name: '毫升', factor: 0.001 },
      { id: 'm3', name: '立方米', factor: 1000 },
      { id: 'gal', name: '加仑', factor: 3.785411784 },
      { id: 'qt', name: '夸脱', factor: 0.946352946 },
    ],
  },
  {
    id: 'time',
    name: '时间',
    icon: '⏰',
    baseUnit: '秒',
    units: [
      { id: 's', name: '秒', factor: 1 },
      { id: 'ms', name: '毫秒', factor: 0.001 },
      { id: 'min', name: '分钟', factor: 60 },
      { id: 'h', name: '小时', factor: 3600 },
      { id: 'd', name: '天', factor: 86400 },
      { id: 'wk', name: '周', factor: 604800 },
    ],
  },
];

function temperatureConvert(value: number, from: string, to: string): number {
  if (from === to) return value;

  let celsius: number;
  switch (from) {
    case 'c':
      celsius = value;
      break;
    case 'f':
      celsius = ((value - 32) * 5) / 9;
      break;
    case 'k':
      celsius = value - 273.15;
      break;
    default:
      return NaN;
  }

  switch (to) {
    case 'c':
      return celsius;
    case 'f':
      return (celsius * 9) / 5 + 32;
    case 'k':
      return celsius + 273.15;
    default:
      return NaN;
  }
}

function convert(
  value: number,
  fromUnit: UnitInfo,
  toUnit: UnitInfo,
  categoryId: Category
): number {
  if (categoryId === 'temperature') {
    return temperatureConvert(value, fromUnit.id, toUnit.id);
  }
  return (value * fromUnit.factor) / toUnit.factor;
}

function formatResult(value: number): string {
  if (isNaN(value) || !isFinite(value)) return '—';
  if (Math.abs(value) >= 1e12 || (Math.abs(value) < 1e-6 && value !== 0)) {
    return value.toExponential(6);
  }
  const str = value.toFixed(8);
  return str.replace(/\.?0+$/, '');
}

export default function UnitConverter() {
  useToolHistory('unit-converter');
  const [activeCategory, setActiveCategory] = useState<Category>('length');
  const [fromUnit, setFromUnit] = useState<string>('m');
  const [toUnit, setToUnit] = useState<string>('km');
  const [inputValue, setInputValue] = useState<string>('');

  const currentCategory = categories.find((c) => c.id === activeCategory)!;
  const fromUnitInfo = currentCategory.units.find((u) => u.id === fromUnit)!;
  const toUnitInfo = currentCategory.units.find((u) => u.id === toUnit)!;

  const result = useMemo(() => {
    const num = parseFloat(inputValue);
    if (isNaN(num)) return null;
    return convert(num, fromUnitInfo, toUnitInfo, activeCategory);
  }, [inputValue, fromUnitInfo, toUnitInfo, activeCategory]);

  const handleCategoryChange = (cat: Category) => {
    setActiveCategory(cat);
    const info = categories.find((c) => c.id === cat)!;
    setFromUnit(info.units[0].id);
    setToUnit(info.units.length > 1 ? info.units[1].id : info.units[0].id);
    setInputValue('');
  };

  const handleSwap = () => {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
  };

  const quickPairs: Record<Category, [string, string][]> = {
    length: [
      ['m', 'ft'],
      ['km', 'mi'],
      ['cm', 'in'],
    ],
    weight: [
      ['kg', 'lb'],
      ['g', 'oz'],
      ['t', 'lb'],
    ],
    temperature: [
      ['c', 'f'],
      ['c', 'k'],
      ['f', 'k'],
    ],
    area: [
      ['m2', 'ft2'],
      ['ha', 'ac'],
      ['km2', 'm2'],
    ],
    volume: [
      ['l', 'gal'],
      ['ml', 'l'],
      ['m3', 'gal'],
    ],
    time: [
      ['h', 'min'],
      ['d', 'h'],
      ['wk', 'd'],
    ],
  };

  return (
    <ToolShell
      title="单位换算"
      toolId="unit-converter"
      category="life"
      maxWidth="4xl"
      icon={
        <Ruler
          className="w-4 h-4"
          style={{ color: 'var(--home-accent-ink)' }}
          strokeWidth={2.1}
        />
      }
    >
      <div className="animate-fade-in">
        {/* 类别选择 */}
        <div className="glass-card p-3 sm:p-4 mb-6">
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {categories.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(cat.id)}
                  className="py-2.5 sm:py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--home-btn-primary-bg)',
                          color: 'var(--home-btn-primary-fg)',
                        }
                      : {
                          backgroundColor: 'var(--home-input-bg)',
                          border: '1px solid var(--home-border-subtle)',
                          color: 'var(--home-text-primary)',
                        }
                  }
                >
                  <span className="block text-lg mb-0.5">{cat.icon}</span>
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* 换算区域 */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 items-start">
          {/* 左侧：输入 & 换算 */}
          <div className="md:col-span-3 space-y-5">
            {/* 从 / 到 单位选择 */}
            <div className="glass-card p-5 sm:p-6 animate-slide-up">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <div className="flex-1 min-w-0">
                  <label
                    htmlFor="unit-from"
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    从
                  </label>
                  <select
                    id="unit-from"
                    value={fromUnit}
                    onChange={(e) => setFromUnit(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                      color: 'var(--home-text-primary)',
                    }}
                  >
                    {currentCategory.units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleSwap}
                  className="mt-5 w-10 h-10 flex items-center justify-center rounded-full shrink-0 transition-all cursor-pointer"
                  style={{
                    backgroundColor: 'var(--home-tag-bg)',
                    border: '1px solid var(--home-tag-border)',
                    color: 'var(--home-accent-ink)',
                  }}
                  title="交换单位"
                  aria-label="交换单位"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>

                <div className="flex-1 min-w-0">
                  <label
                    htmlFor="unit-to"
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    到
                  </label>
                  <select
                    id="unit-to"
                    value={toUnit}
                    onChange={(e) => setToUnit(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                      color: 'var(--home-text-primary)',
                    }}
                  >
                    {currentCategory.units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* 输入框 */}
            <div
              className="glass-card p-5 sm:p-6 animate-slide-up"
              style={{ animationDelay: '60ms' }}
            >
              <label
                htmlFor="unit-input"
                className="block text-sm font-bold mb-3"
                style={{ color: 'var(--home-text-primary)' }}
              >
                输入数值
                <span
                  className="font-normal ml-2"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  ({fromUnitInfo.name})
                </span>
              </label>
              <div
                className="site-focus-shell rounded-xl px-4 py-3"
                style={{
                  backgroundColor: 'var(--home-input-bg)',
                  border: '1px solid var(--home-border-subtle)',
                }}
              >
                <input
                  id="unit-input"
                  type="number"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={`请输入 ${fromUnitInfo.name} 数值`}
                  className="site-focus-inner w-full bg-transparent text-base font-mono"
                  style={{ color: 'var(--home-text-primary)' }}
                />
              </div>
            </div>

            {/* 常用换算快捷 */}
            <div
              className="glass-card p-5 sm:p-6 animate-slide-up"
              style={{ animationDelay: '120ms' }}
            >
              <h2
                className="text-base font-bold mb-4"
                style={{ color: 'var(--home-text-primary)' }}
              >
                常用换算
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {quickPairs[activeCategory].map(([f, t]) => {
                  const fInfo = currentCategory.units.find((u) => u.id === f);
                  const tInfo = currentCategory.units.find((u) => u.id === t);
                  if (!fInfo || !tInfo) return null;
                  return (
                    <button
                      key={`${f}-${t}`}
                      type="button"
                      onClick={() => {
                        setFromUnit(f);
                        setToUnit(t);
                      }}
                      className="py-3 px-4 rounded-xl text-center text-sm font-medium transition-all cursor-pointer"
                      style={{
                        backgroundColor: 'var(--home-input-bg)',
                        border: '1px solid var(--home-border-subtle)',
                        color: 'var(--home-text-primary)',
                      }}
                    >
                      {fInfo.name} → {tInfo.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 右侧：结果 */}
          <div className="md:col-span-2">
            <div
              className="glass-card p-5 sm:p-6 md:sticky md:top-24 animate-slide-up"
              style={{ animationDelay: '90ms' }}
            >
              <h2
                className="text-base font-bold mb-5"
                style={{ color: 'var(--home-text-primary)' }}
              >
                换算结果
              </h2>

              {result !== null ? (
                <div className="space-y-5 animate-fade-in">
                  <div className="text-center">
                    <div
                      className="text-xs font-medium mb-1"
                      style={{ color: 'var(--home-text-secondary)' }}
                    >
                      {fromUnitInfo.name}
                    </div>
                    <div
                      className="text-2xl font-bold font-mono tabular-nums break-all"
                      style={{ color: 'var(--home-text-primary)' }}
                    >
                      {formatResult(parseFloat(inputValue))}
                    </div>
                  </div>

                  <div
                    className="flex justify-center"
                    style={{ color: 'var(--home-accent-ink)' }}
                  >
                    <ArrowDown className="w-5 h-5" />
                  </div>

                  <div className="text-center">
                    <div
                      className="text-xs font-medium mb-1"
                      style={{ color: 'var(--home-text-secondary)' }}
                    >
                      {toUnitInfo.name}
                    </div>
                    <div
                      className="text-3xl sm:text-4xl font-bold font-mono tabular-nums break-all"
                      style={{ color: 'var(--home-accent-ink)' }}
                    >
                      {formatResult(result)}
                    </div>
                  </div>

                  <div
                    className="pt-4 border-t"
                    style={{ borderColor: 'var(--home-divider)' }}
                  >
                    <p
                      className="text-xs font-mono text-center"
                      style={{ color: 'var(--home-text-secondary)' }}
                    >
                      1 {fromUnitInfo.name} ={' '}
                      {formatResult(
                        convert(1, fromUnitInfo, toUnitInfo, activeCategory)
                      )}{' '}
                      {toUnitInfo.name}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-10">
                  <div className="text-4xl mb-3">🔢</div>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    输入数值查看
                    <br />
                    换算结果
                  </p>
                </div>
              )}

              {/* 类别所有单位速查 */}
              <div
                className="mt-7 pt-5 border-t"
                style={{ borderColor: 'var(--home-divider)' }}
              >
                <h3
                  className="text-xs font-semibold mb-3"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  {currentCategory.name}单位参考
                </h3>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {currentCategory.units.map((u) => {
                    let ratio: string;
                    if (activeCategory === 'temperature') {
                      ratio = '—';
                    } else {
                      const baseValue = convert(
                        1,
                        u,
                        currentCategory.units[0],
                        activeCategory
                      );
                      ratio = `1 ${u.name} = ${formatResult(baseValue)} ${currentCategory.units[0].name}`;
                    }
                    return (
                      <div
                        key={u.id}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span
                          className="font-medium"
                          style={{ color: 'var(--home-text-primary)' }}
                        >
                          {u.name}
                        </span>
                        <span
                          className="font-mono text-right"
                          style={{ color: 'var(--home-text-secondary)' }}
                        >
                          {ratio}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ToolShell>
  );
}
