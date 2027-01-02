'use client';

import { useState, useCallback } from 'react';
import { Check, Copy, Dices } from 'lucide-react';
import ToolShell from '@/components/ToolShell';
import { useToolHistory } from '@/lib/useToolHistory';

type Mode = 'number' | 'string' | 'uuid' | 'password';

function generateRandomNumber(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateRandomString(length: number): string {
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function generatePassword(length: number): string {
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const numbers = '0123456789';
  const symbols = '!@#$%^&*()_+-=[]{}|;:,.<>?';
  const all = uppercase + lowercase + numbers + symbols;

  let password = '';
  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += symbols[Math.floor(Math.random() * symbols.length)];

  for (let i = 4; i < length; i++) {
    password += all[Math.floor(Math.random() * all.length)];
  }

  return password
    .split('')
    .sort(() => Math.random() - 0.5)
    .join('');
}

export default function RandomGenerator() {
  useToolHistory('random-generator');
  const [mode, setMode] = useState<Mode>('number');
  const [minVal, setMinVal] = useState('1');
  const [maxVal, setMaxVal] = useState('100');
  const [strLength, setStrLength] = useState('16');
  const [pwdLength, setPwdLength] = useState('16');
  const [count, setCount] = useState('1');
  const [results, setResults] = useState<string[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopy = useCallback((text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 1500);
  }, []);

  const handleCopyAll = useCallback(() => {
    navigator.clipboard.writeText(results.join('\n'));
    setCopiedIndex(-1);
    setTimeout(() => setCopiedIndex(null), 1500);
  }, [results]);

  const handleGenerate = useCallback(() => {
    const n = Math.min(Math.max(parseInt(count) || 1, 1), 100);
    const res: string[] = [];

    for (let i = 0; i < n; i++) {
      switch (mode) {
        case 'number': {
          const min = parseInt(minVal) || 0;
          const max = parseInt(maxVal) || 100;
          res.push(
            String(
              generateRandomNumber(Math.min(min, max), Math.max(min, max))
            )
          );
          break;
        }
        case 'string':
          res.push(
            generateRandomString(
              Math.min(Math.max(parseInt(strLength) || 16, 1), 256)
            )
          );
          break;
        case 'uuid':
          res.push(generateUUID());
          break;
        case 'password':
          res.push(
            generatePassword(
              Math.min(Math.max(parseInt(pwdLength) || 16, 4), 128)
            )
          );
          break;
      }
    }

    setResults(res);
    setCopiedIndex(null);
  }, [mode, minVal, maxVal, strLength, pwdLength, count]);

  const modes: { key: Mode; label: string; icon: string }[] = [
    { key: 'number', label: '随机数', icon: '🔢' },
    { key: 'string', label: '随机字符串', icon: '🔤' },
    { key: 'uuid', label: 'UUID', icon: '🆔' },
    { key: 'password', label: '密码', icon: '🔐' },
  ];

  return (
    <ToolShell
      title="随机数生成器"
      toolId="random-generator"
      category="entertainment"
      maxWidth="4xl"
      icon={
        <Dices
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
            <div className="glass-card p-5 sm:p-6 md:sticky md:top-24">
              <div className="flex items-center justify-between mb-5">
                <h2
                  className="text-base font-bold"
                  style={{ color: 'var(--home-text-primary)' }}
                >
                  生成结果
                </h2>
                {results.length > 1 && (
                  <button
                    type="button"
                    onClick={handleCopyAll}
                    className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full transition-colors cursor-pointer"
                    style={{
                      backgroundColor: 'var(--home-tag-bg)',
                      color: 'var(--home-tag-ink)',
                    }}
                  >
                    {copiedIndex === -1 ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedIndex === -1 ? '已复制' : '复制全部'}</span>
                  </button>
                )}
              </div>

              {results.length > 0 ? (
                <div className="space-y-2 max-h-[420px] overflow-y-auto animate-fade-in">
                  {results.map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between gap-2 rounded-xl px-3 py-2"
                      style={{
                        backgroundColor: 'var(--home-input-bg)',
                        border: '1px solid var(--home-border-subtle)',
                      }}
                    >
                      <span
                        className="text-sm font-mono font-medium truncate flex-1"
                        style={{ color: 'var(--home-text-primary)' }}
                      >
                        {item}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(item, i)}
                        className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                        style={{
                          backgroundColor: 'var(--home-chip-muted-bg)',
                          color:
                            copiedIndex === i
                              ? 'var(--home-accent-ink)'
                              : 'var(--home-text-secondary)',
                        }}
                      >
                        {copiedIndex === i ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedIndex === i ? '已复制' : '复制'}</span>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="text-4xl mb-3">🎲</div>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    选择模式并点击生成
                    <br />
                    获取随机结果
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 设置区域 */}
          <div className="md:col-span-2 space-y-5">
            {/* 模式选择 */}
            <div className="glass-card p-5 sm:p-6">
              <h2
                className="text-base font-bold mb-4"
                style={{ color: 'var(--home-text-primary)' }}
              >
                生成模式
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {modes.map((m) => {
                  const active = mode === m.key;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => {
                        setMode(m.key);
                        setResults([]);
                      }}
                      className="py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer"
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
                      <span className="block text-lg mb-1">{m.icon}</span>
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 参数设置 */}
            <div
              className="glass-card p-5 sm:p-6 animate-slide-up"
              style={{ animationDelay: '60ms' }}
            >
              <h2
                className="text-base font-bold mb-4"
                style={{ color: 'var(--home-text-primary)' }}
              >
                参数设置
              </h2>

              {mode === 'number' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="rand-min"
                      className="block text-xs font-medium mb-1.5"
                      style={{ color: 'var(--home-text-secondary)' }}
                    >
                      最小值
                    </label>
                    <div
                      className="site-focus-shell rounded-xl px-3.5 py-2.5"
                      style={{
                        backgroundColor: 'var(--home-input-bg)',
                        border: '1px solid var(--home-border-subtle)',
                      }}
                    >
                      <input
                        id="rand-min"
                        type="number"
                        value={minVal}
                        onChange={(e) => setMinVal(e.target.value)}
                        className="site-focus-inner w-full bg-transparent text-sm font-mono"
                        style={{ color: 'var(--home-text-primary)' }}
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="rand-max"
                      className="block text-xs font-medium mb-1.5"
                      style={{ color: 'var(--home-text-secondary)' }}
                    >
                      最大值
                    </label>
                    <div
                      className="site-focus-shell rounded-xl px-3.5 py-2.5"
                      style={{
                        backgroundColor: 'var(--home-input-bg)',
                        border: '1px solid var(--home-border-subtle)',
                      }}
                    >
                      <input
                        id="rand-max"
                        type="number"
                        value={maxVal}
                        onChange={(e) => setMaxVal(e.target.value)}
                        className="site-focus-inner w-full bg-transparent text-sm font-mono"
                        style={{ color: 'var(--home-text-primary)' }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {mode === 'string' && (
                <div>
                  <label
                    htmlFor="rand-str-len"
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    字符串长度
                  </label>
                  <div
                    className="site-focus-shell rounded-xl px-3.5 py-2.5"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                    }}
                  >
                    <input
                      id="rand-str-len"
                      type="number"
                      value={strLength}
                      onChange={(e) => setStrLength(e.target.value)}
                      min="1"
                      max="256"
                      className="site-focus-inner w-full bg-transparent text-sm font-mono"
                      style={{ color: 'var(--home-text-primary)' }}
                    />
                  </div>
                  <p
                    className="mt-2 text-xs"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    包含大小写字母和数字，长度 1-256
                  </p>
                </div>
              )}

              {mode === 'uuid' && (
                <p
                  className="text-sm leading-relaxed"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  UUID (通用唯一标识符) 将自动生成标准 v4 格式。
                </p>
              )}

              {mode === 'password' && (
                <div>
                  <label
                    htmlFor="rand-pwd-len"
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    密码长度
                  </label>
                  <div
                    className="site-focus-shell rounded-xl px-3.5 py-2.5"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                    }}
                  >
                    <input
                      id="rand-pwd-len"
                      type="number"
                      value={pwdLength}
                      onChange={(e) => setPwdLength(e.target.value)}
                      min="4"
                      max="128"
                      className="site-focus-inner w-full bg-transparent text-sm font-mono"
                      style={{ color: 'var(--home-text-primary)' }}
                    />
                  </div>
                  <p
                    className="mt-2 text-xs"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    包含大小写字母、数字和特殊符号，长度 4-128
                  </p>
                </div>
              )}
            </div>

            {/* 生成数量 */}
            <div
              className="glass-card p-5 sm:p-6 animate-slide-up"
              style={{ animationDelay: '120ms' }}
            >
              <label
                htmlFor="rand-count"
                className="block text-base font-bold mb-3"
                style={{ color: 'var(--home-text-primary)' }}
              >
                生成数量
              </label>
              <div
                className="site-focus-shell rounded-xl px-3.5 py-2.5"
                style={{
                  backgroundColor: 'var(--home-input-bg)',
                  border: '1px solid var(--home-border-subtle)',
                }}
              >
                <input
                  id="rand-count"
                  type="number"
                  value={count}
                  onChange={(e) => setCount(e.target.value)}
                  min="1"
                  max="100"
                  className="site-focus-inner w-full bg-transparent text-sm font-mono"
                  style={{ color: 'var(--home-text-primary)' }}
                />
              </div>
              <p
                className="mt-2 text-xs"
                style={{ color: 'var(--home-text-secondary)' }}
              >
                一次最多生成 100 个
              </p>
            </div>

            {/* 生成按钮 */}
            <button
              type="button"
              onClick={handleGenerate}
              className="w-full py-3.5 rounded-xl text-sm font-bold transition-all hover:opacity-95 active:scale-[0.98] cursor-pointer"
              style={{
                backgroundColor: 'var(--home-btn-primary-bg)',
                color: 'var(--home-btn-primary-fg)',
              }}
            >
              生成
            </button>
          </div>
        </div>
      </div>
    </ToolShell>
  );
}
