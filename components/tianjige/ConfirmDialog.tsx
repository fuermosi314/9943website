'use client';

interface ConfirmDialogProps {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({ message, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center backdrop-blur-sm p-4"
      style={{ backgroundColor: 'var(--home-modal-backdrop)' }}
    >
      <div
        className="rounded-2xl max-w-sm w-full border shadow-2xl p-5"
        style={{ backgroundColor: 'var(--home-modal-bg)', borderColor: 'var(--home-border-strong)' }}
      >
        <p className="text-[var(--home-text-primary)] text-sm mb-5">{message}</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 py-2 bg-[var(--home-error-bg)] border border-[var(--home-error-border)] text-[var(--home-error-ink)] hover:opacity-90 rounded-xl font-medium transition-opacity text-sm cursor-pointer"
          >
            确定
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2 bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] hover:border-[var(--home-accent)] rounded-xl font-medium transition-colors text-sm cursor-pointer"
          >
            取消
          </button>
        </div>
      </div>
    </div>
  );
}
