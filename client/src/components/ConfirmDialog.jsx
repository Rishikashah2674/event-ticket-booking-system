import { useEffect } from 'react';
import Icon from './Icon';

/**
 * Accessible confirmation dialog used before destructive actions.
 */
export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  busy = false,
  busyLabel = 'Working...',
  tone = 'danger',
  children,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onCancel?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel?.();
      }}
    >
      <div className="w-full max-w-md animate-fade-up rounded-2xl border border-line bg-ink p-6 shadow-card">
        <div
          className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl ${
            tone === 'danger' ? 'bg-coral/15 text-coral' : 'bg-brand/15 text-lavender'
          }`}
        >
          <Icon name={tone === 'danger' ? 'alert' : 'info'} className="h-6 w-6" />
        </div>
        <h2 id="confirm-dialog-title" className="text-lg font-bold text-snow">
          {title}
        </h2>
        {description && <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>}
        {children}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} disabled={busy} className="btn-ghost">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={tone === 'danger' ? 'btn-danger' : 'btn-primary'}
          >
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
