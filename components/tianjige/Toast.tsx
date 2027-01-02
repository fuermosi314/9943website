'use client';

interface ToastProps {
  message: string;
  type?: 'info' | 'success';
}

export default function Toast({ message, type = 'info' }: ToastProps) {
  return (
    <div
      className={`fixed top-20 left-1/2 -translate-x-1/2 z-[90] px-4 py-2 rounded-xl text-sm font-medium shadow-lg animate-fade-in border backdrop-blur-xl ${
        type === 'success'
          ? 'bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] border-transparent'
          : ''
      }`}
      style={
        type === 'success'
          ? undefined
          : {
              backgroundColor: 'var(--home-modal-bg)',
              borderColor: 'var(--home-border-strong)',
              color: 'var(--home-text-primary)',
            }
      }
    >
      {message}
    </div>
  );
}
