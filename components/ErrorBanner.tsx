'use client';

import { AlertCircle, X } from 'lucide-react';

interface Props {
  message: string;
  onDismiss: () => void;
}

export default function ErrorBanner({ message, onDismiss }: Props) {
  return (
    <div
      role="alert"
      className="rounded-2xl px-4 py-3.5 flex items-start gap-3 animate-fade-in backdrop-blur-md"
      style={{
        backgroundColor: 'var(--home-error-bg)',
        border: '1px solid var(--home-error-border)',
        color: 'var(--home-error-ink)',
      }}
    >
      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" strokeWidth={2} />
      <p className="text-sm font-medium flex-1 leading-relaxed">{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="关闭错误提示"
        className="p-1 rounded-lg opacity-80 hover:opacity-100 transition-opacity cursor-pointer shrink-0"
        style={{ color: 'var(--home-error-ink)' }}
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
