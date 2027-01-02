'use client';

import { useState, useMemo } from 'react';
import { Scale } from 'lucide-react';
import ToolShell from '@/components/ToolShell';
import { useToolHistory } from '@/lib/useToolHistory';

type Unit = 'metric' | 'imperial';

interface BMIResult {
  value: number;
  category: string;
  color: string;
  description: string;
}

export default function BMICalculator() {
  useToolHistory('bmi');
  const [unit, setUnit] = useState<Unit>('metric');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');

  const bmiResult = useMemo<BMIResult | null>(() => {
    const h = parseFloat(height);
    const w = parseFloat(weight);

    if (!h || !w || h <= 0 || w <= 0) return null;

    let bmi: number;
    if (unit === 'metric') {
      const heightInMeters = h / 100;
      bmi = w / (heightInMeters * heightInMeters);
    } else {
      bmi = (w / (h * h)) * 703;
    }

    bmi = Math.round(bmi * 10) / 10;

    if (bmi < 18.5) {
      return {
        value: bmi,
        category: '偏瘦',
        color: '#2563eb',
        description: '体重过轻，建议适当增加营养摄入',
      };
    } else if (bmi < 24) {
      return {
        value: bmi,
        category: '正常',
        color: '#16a34a',
        description: '体重正常，请继续保持健康的生活方式',
      };
    } else if (bmi < 28) {
      return {
        value: bmi,
        category: '偏胖',
        color: '#d97706',
        description: '体重偏重，建议适当控制饮食并增加运动',
      };
    } else {
      return {
        value: bmi,
        category: '肥胖',
        color: '#dc2626',
        description: '肥胖，建议咨询医生并制定健康的减重计划',
      };
    }
  }, [height, weight, unit]);

  const bmiRanges = [
    { range: '< 18.5', category: '偏瘦', color: '#2563eb' },
    { range: '18.5 - 23.9', category: '正常', color: '#16a34a' },
    { range: '24 - 27.9', category: '偏胖', color: '#d97706' },
    { range: '>= 28', category: '肥胖', color: '#dc2626' },
  ];

  return (
    <ToolShell
      title="BMI 计算器"
      toolId="bmi"
      category="life"
      maxWidth="4xl"
      icon={
        <Scale
          className="w-4 h-4"
          style={{ color: 'var(--home-accent-ink)' }}
          strokeWidth={2.1}
        />
      }
    >
      <div className="animate-fade-in">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* 结果显示 */}
          <div className="md:col-span-1">
            <div className="glass-card p-6 md:sticky md:top-24">
              <h2
                className="text-base font-bold mb-5"
                style={{ color: 'var(--home-text-primary)' }}
              >
                计算结果
              </h2>

              {bmiResult ? (
                <div className="space-y-6 animate-fade-in">
                  <div className="text-center">
                    <div
                      className="text-5xl font-bold font-mono tabular-nums mb-2"
                      style={{ color: bmiResult.color }}
                    >
                      {bmiResult.value}
                    </div>
                    <div
                      className="inline-block px-4 py-1.5 rounded-full text-sm font-semibold"
                      style={{
                        backgroundColor: `${bmiResult.color}1F`,
                        border: `1px solid ${bmiResult.color}44`,
                        color: bmiResult.color,
                      }}
                    >
                      {bmiResult.category}
                    </div>
                  </div>

                  <p
                    className="text-sm text-center leading-relaxed"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    {bmiResult.description}
                  </p>

                  {/* BMI 进度条 */}
                  <div>
                    <div
                      className="flex justify-between text-xs font-mono mb-2"
                      style={{ color: 'var(--home-text-secondary)' }}
                    >
                      <span>10</span>
                      <span>40</span>
                    </div>
                    <div
                      className="h-3 rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--home-chip-muted-bg)' }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(Math.max(((bmiResult.value - 10) / 30) * 100, 4), 100)}%`,
                          background:
                            'linear-gradient(90deg, #2563eb, #16a34a, #d97706, #dc2626)',
                        }}
                      />
                    </div>
                    <div className="relative mt-1 h-4">
                      {[18.5, 24, 28].map((mark) => (
                        <div
                          key={mark}
                          className="absolute text-[10px] font-mono"
                          style={{
                            left: `${((mark - 10) / 30) * 100}%`,
                            color: 'var(--home-text-secondary)',
                          }}
                        >
                          |
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="text-4xl mb-3">📊</div>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    输入身高和体重
                    <br />
                    查看 BMI 结果
                  </p>
                </div>
              )}

              {/* BMI 参考表 */}
              <div
                className="mt-7 pt-5 border-t"
                style={{ borderColor: 'var(--home-divider)' }}
              >
                <h3
                  className="text-xs font-semibold mb-3"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  BMI 参考范围
                </h3>
                <div className="space-y-2">
                  {bmiRanges.map((item) => (
                    <div
                      key={item.category}
                      className="flex items-center justify-between text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span style={{ color: 'var(--home-text-primary)' }}>
                          {item.category}
                        </span>
                      </div>
                      <span
                        className="font-mono text-xs"
                        style={{ color: 'var(--home-text-secondary)' }}
                      >
                        {item.range}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 输入区域 */}
          <div className="md:col-span-2 space-y-5">
            {/* 单位切换 */}
            <div className="glass-card p-5 sm:p-6">
              <h2
                className="text-base font-bold mb-4"
                style={{ color: 'var(--home-text-primary)' }}
              >
                计量单位
              </h2>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setUnit('metric');
                    setHeight('');
                    setWeight('');
                  }}
                  className="flex-1 py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer"
                  style={
                    unit === 'metric'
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
                  公制 (cm / kg)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUnit('imperial');
                    setHeight('');
                    setWeight('');
                  }}
                  className="flex-1 py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer"
                  style={
                    unit === 'imperial'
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
                  英制 (in / lbs)
                </button>
              </div>
            </div>

            {/* 身高输入 */}
            <div
              className="glass-card p-5 sm:p-6 animate-slide-up"
              style={{ animationDelay: '60ms' }}
            >
              <label
                htmlFor="bmi-height"
                className="block text-base font-bold mb-3"
                style={{ color: 'var(--home-text-primary)' }}
              >
                身高
                <span
                  className="text-sm font-normal ml-2"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  ({unit === 'metric' ? '厘米 cm' : '英寸 in'})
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
                  id="bmi-height"
                  type="number"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  placeholder={
                    unit === 'metric'
                      ? '请输入身高，例如 170'
                      : '请输入身高，例如 67'
                  }
                  className="site-focus-inner w-full bg-transparent text-sm font-mono"
                  style={{ color: 'var(--home-text-primary)' }}
                  min="0"
                  step="0.1"
                />
              </div>
              {unit === 'imperial' && (
                <p
                  className="mt-2 text-xs"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  提示: 1 英尺 = 12 英寸，例如 5&apos;7&quot; = 67 英寸
                </p>
              )}
            </div>

            {/* 体重输入 */}
            <div
              className="glass-card p-5 sm:p-6 animate-slide-up"
              style={{ animationDelay: '120ms' }}
            >
              <label
                htmlFor="bmi-weight"
                className="block text-base font-bold mb-3"
                style={{ color: 'var(--home-text-primary)' }}
              >
                体重
                <span
                  className="text-sm font-normal ml-2"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  ({unit === 'metric' ? '千克 kg' : '磅 lbs'})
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
                  id="bmi-weight"
                  type="number"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder={
                    unit === 'metric'
                      ? '请输入体重，例如 65'
                      : '请输入体重，例如 143'
                  }
                  className="site-focus-inner w-full bg-transparent text-sm font-mono"
                  style={{ color: 'var(--home-text-primary)' }}
                  min="0"
                  step="0.1"
                />
              </div>
            </div>

            {/* 快速填充 */}
            <div
              className="glass-card p-5 sm:p-6 animate-slide-up"
              style={{ animationDelay: '180ms' }}
            >
              <h2
                className="text-base font-bold mb-4"
                style={{ color: 'var(--home-text-primary)' }}
              >
                快速填充
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(unit === 'metric'
                  ? [
                      { label: '标准女性', h: '163', w: '55' },
                      { label: '标准男性', h: '175', w: '70' },
                      { label: '偏瘦女性', h: '165', w: '48' },
                      { label: '偏胖男性', h: '178', w: '90' },
                    ]
                  : [
                      { label: '标准女性', h: '64', w: '121' },
                      { label: '标准男性', h: '69', w: '154' },
                      { label: '偏瘦女性', h: '65', w: '106' },
                      { label: '偏胖男性', h: '70', w: '198' },
                    ]
                ).map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setHeight(item.h);
                      setWeight(item.w);
                    }}
                    className="py-3 px-3 rounded-xl text-center transition-all cursor-pointer"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                    }}
                  >
                    <div
                      className="text-sm font-semibold"
                      style={{ color: 'var(--home-text-primary)' }}
                    >
                      {item.label}
                    </div>
                    <div
                      className="text-xs font-mono mt-1"
                      style={{ color: 'var(--home-text-secondary)' }}
                    >
                      {item.h}
                      {unit === 'metric' ? 'cm' : 'in'} / {item.w}
                      {unit === 'metric' ? 'kg' : 'lbs'}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </ToolShell>
  );
}
