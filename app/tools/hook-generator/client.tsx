'use client';
import { useToolHistory } from '@/lib/useToolHistory';

import { useState, useEffect } from 'react';
import ToolShell from '@/components/ToolShell';
import { Platform, ContentType, Hook, GenerateResponse, HistoryRecord } from '@/lib/types';
import { saveHistory } from '@/lib/storage';
import TopicInput from '@/components/TopicInput';
import PlatformSelector from '@/components/PlatformSelector';
import ContentTypeSelector from '@/components/ContentTypeSelector';
import HookGrid from '@/components/HookGrid';
import ErrorBanner from '@/components/ErrorBanner';
import HistoryPanel from '@/components/HistoryPanel';

export default function HookGenerator() {
  useToolHistory('hook-generator');
  const [topic, setTopic] = useState('');
  const [platform, setPlatform] = useState<Platform>('xiaohongshu');
  const [contentType, setContentType] = useState<ContentType>('video');
  const [hooks, setHooks] = useState<Hook[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [historyKey, setHistoryKey] = useState(0);
  // 登录状态初始为 false，在 effect 中恢复（惰性初始化读 localStorage 会导致 hydration 首帧不一致）
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem('hook-generator-auth') === 'true') setAuthenticated(true);
    } catch {}
  }, []);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const handlePasswordSubmit = async () => {
    const encoded = new TextEncoder().encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
    const hash = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
    if (hash === 'fb8659cc7e7458605e62496877c123427700fb068851aff245693067e71bcebe') {
      localStorage.setItem('hook-generator-auth', 'true');
      setAuthenticated(true);
      setPasswordError('');
    } else {
      setPasswordError('密码错误');
    }
  };

  const canGenerate = authenticated && topic.trim().length > 0 && !loading;

  const handleGenerate = async () => {
    if (!canGenerate) return;

    setLoading(true);
    setError('');
    setHooks([]);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topic.trim(), platform, contentType }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || '生成失败，请重试');
        return;
      }

      const parsed = data as GenerateResponse;
      setHooks(parsed.hooks);

      const record: HistoryRecord = {
        id: Date.now().toString(),
        topic: topic.trim(),
        platform,
        contentType,
        hooks: parsed.hooks,
        createdAt: new Date().toISOString(),
      };
      saveHistory(record);
      setHistoryKey((k) => k + 1);
    } catch {
      setError('网络连接失败，请检查网络后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleHistorySelect = (record: HistoryRecord) => {
    setTopic(record.topic);
    setPlatform(record.platform);
    setContentType(record.contentType);
    setHooks(record.hooks);
    setError('');
  };

  return (
    <ToolShell title="爆款开头生成器" toolId="hook-generator" category="entertainment" maxWidth="4xl">
      {!authenticated ? (
        /* 密码验证 */
        <div className="max-w-sm mx-auto mt-12">
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-[var(--home-tag-bg)] border border-[var(--home-tag-border)] flex items-center justify-center shadow-sm">
              <span className="text-2xl">🔒</span>
            </div>
            <h2 className="text-2xl font-bold text-[var(--home-text-primary)] mb-2">需要验证</h2>
            <p className="text-[var(--home-text-secondary)] text-sm">请输入密码以使用此工具</p>
          </div>
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="site-focus-shell rounded-xl bg-[var(--home-input-bg)] border border-[var(--home-border-subtle)]">
              <input
                type="password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setPasswordError(''); }}
                onKeyDown={(e) => e.key === 'Enter' && handlePasswordSubmit()}
                placeholder="请输入密码"
                className="site-focus-inner w-full px-4 py-3 bg-transparent rounded-xl text-[var(--home-text-primary)] text-base sm:text-sm placeholder:text-[var(--home-text-secondary)]/70"
              />
            </div>
            {passwordError && (
              <p className="text-[var(--home-error-ink)] text-sm">{passwordError}</p>
            )}
            <button
              type="button"
              onClick={handlePasswordSubmit}
              className="w-full py-3 bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] hover:opacity-90 rounded-xl font-semibold transition-opacity cursor-pointer shadow-sm"
            >
              确认
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Header */}
          <div className="text-center mb-8">
            <h2 className="text-3xl md:text-4xl font-bold text-[var(--home-text-primary)]">
              AI Hook Lab
            </h2>
            <p className="mt-2 text-[var(--home-text-secondary)] text-base sm:text-lg">
              输入主题，AI 帮你生成 10 个不同风格的爆款开头
            </p>
          </div>

          {/* 输入区域 */}
          <div className="glass-card rounded-2xl p-6 mb-6 space-y-5">
            <TopicInput value={topic} onChange={setTopic} />
            <PlatformSelector value={platform} onChange={setPlatform} />
            <ContentTypeSelector value={contentType} onChange={setContentType} />

            <button
              type="button"
              onClick={handleGenerate}
              disabled={!canGenerate}
              className="w-full py-3.5 bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] hover:opacity-90 disabled:opacity-45 rounded-xl font-bold text-base sm:text-lg transition-all shadow-sm cursor-pointer disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  生成中…
                </span>
              ) : (
                '生成爆款 Hook'
              )}
            </button>
          </div>

          {/* 错误提示 */}
          {error && (
            <div className="mb-6">
              <ErrorBanner message={error} onDismiss={() => setError('')} />
            </div>
          )}

          {/* 结果区域 */}
          <HookGrid hooks={hooks} loading={loading} />
        </>
      )}

      {/* 历史面板 */}
      <HistoryPanel onSelect={handleHistorySelect} refreshKey={historyKey} />
    </ToolShell>
  );
}
