'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, MessageSquareHeart, Send } from 'lucide-react';
import ToolShell from '@/components/ToolShell';
import ErrorBanner from '@/components/ErrorBanner';

export default function FeedbackPage() {
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('sending');

    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_key: '9fbbd080-d6e7-4bcd-9e78-27e79736cde6',
          name: formData.name,
          email: formData.email,
          message: formData.message,
          from_name: '9943小工具大全 - 用户反馈',
        }),
      });

      const data = await res.json();
      if (data.success) {
        setStatus('success');
        setFormData({ name: '', email: '', message: '' });
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    }
  };

  return (
    <ToolShell
      title="意见反馈"
      fallbackHref="/"
      maxWidth="2xl"
      icon={
        <MessageSquareHeart
          className="w-4 h-4"
          style={{ color: 'var(--home-accent-ink)' }}
          strokeWidth={2.1}
        />
      }
    >
      <div className="max-w-lg mx-auto animate-fade-in">
        <div className="text-center mb-8">
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-3"
            style={{
              backgroundColor: 'var(--home-tag-bg)',
              border: '1px solid var(--home-tag-border)',
              color: 'var(--home-tag-ink)',
            }}
          >
            <MessageSquareHeart className="w-3.5 h-3.5" />
            用户声音
          </span>
          <h2
            className="text-2xl sm:text-3xl font-bold mb-2"
            style={{ color: 'var(--home-text-primary)' }}
          >
            你的建议很重要
          </h2>
          <p
            className="text-sm leading-relaxed"
            style={{ color: 'var(--home-text-secondary)' }}
          >
            有任何建议、问题反馈或新工具需求，欢迎直接留言给作者
          </p>
        </div>

        {status === 'success' ? (
          <div className="glass-card p-8 text-center space-y-4">
            <div
              className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center"
              style={{
                backgroundColor: 'var(--home-tag-bg)',
                border: '1px solid var(--home-tag-border)',
                color: 'var(--home-accent-ink)',
              }}
            >
              <CheckCircle2 className="w-7 h-7" strokeWidth={2} />
            </div>
            <h3
              className="text-xl font-bold"
              style={{ color: 'var(--home-text-primary)' }}
            >
              感谢你的反馈！
            </h3>
            <p
              className="text-sm"
              style={{ color: 'var(--home-text-secondary)' }}
            >
              作者会认真阅读你的每一条建议
            </p>
            <div className="pt-2">
              <Link
                href="/"
                className="inline-flex items-center justify-center px-6 py-3 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--home-btn-primary-bg)',
                  color: 'var(--home-btn-primary-fg)',
                }}
              >
                返回首页
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="glass-card p-6 sm:p-7 space-y-5">
            <div>
              <label
                htmlFor="feedback-name"
                className="block text-sm font-medium mb-2"
                style={{ color: 'var(--home-text-primary)' }}
              >
                昵称{' '}
                <span
                  className="text-xs font-normal"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  （选填）
                </span>
              </label>
              <div
                className="site-focus-shell rounded-xl px-3.5 py-2.5"
                style={{
                  backgroundColor: 'var(--home-input-bg)',
                  border: '1px solid var(--home-border-subtle)',
                }}
              >
                <input
                  id="feedback-name"
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="怎么称呼你"
                  className="site-focus-inner w-full bg-transparent text-sm"
                  style={{ color: 'var(--home-text-primary)' }}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="feedback-email"
                className="block text-sm font-medium mb-2"
                style={{ color: 'var(--home-text-primary)' }}
              >
                邮箱{' '}
                <span
                  className="text-xs font-normal"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  （选填）
                </span>
              </label>
              <div
                className="site-focus-shell rounded-xl px-3.5 py-2.5"
                style={{
                  backgroundColor: 'var(--home-input-bg)',
                  border: '1px solid var(--home-border-subtle)',
                }}
              >
                <input
                  id="feedback-email"
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="方便作者联系你"
                  className="site-focus-inner w-full bg-transparent text-sm"
                  style={{ color: 'var(--home-text-primary)' }}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="feedback-message"
                className="block text-sm font-medium mb-2"
                style={{ color: 'var(--home-text-primary)' }}
              >
                你的建议 <span style={{ color: 'var(--home-accent-ink)' }}>*</span>
              </label>
              <div
                className="site-focus-shell rounded-xl px-3.5 py-2.5"
                style={{
                  backgroundColor: 'var(--home-input-bg)',
                  border: '1px solid var(--home-border-subtle)',
                }}
              >
                <textarea
                  id="feedback-message"
                  value={formData.message}
                  onChange={(e) =>
                    setFormData({ ...formData, message: e.target.value })
                  }
                  placeholder="告诉作者你的想法..."
                  required
                  rows={5}
                  className="site-focus-inner w-full bg-transparent text-sm leading-relaxed resize-none"
                  style={{ color: 'var(--home-text-primary)' }}
                />
              </div>
            </div>

            {status === 'error' && (
              <ErrorBanner
                message="发送失败，请稍后再试"
                onDismiss={() => setStatus('idle')}
              />
            )}

            <button
              type="submit"
              disabled={status === 'sending' || !formData.message.trim()}
              className="w-full py-3.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-all duration-150 hover:opacity-95 active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              style={{
                backgroundColor: 'var(--home-btn-primary-bg)',
                color: 'var(--home-btn-primary-fg)',
              }}
            >
              <Send className="w-4 h-4" />
              <span>{status === 'sending' ? '发送中...' : '提交反馈'}</span>
            </button>
          </form>
        )}
      </div>
    </ToolShell>
  );
}
