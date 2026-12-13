const STYLES = {
  error: 'bg-rose-50 border-rose-200 text-rose-800',
  success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  info: 'bg-sky-50 border-sky-200 text-sky-800',
};

export default function Alert({ type = 'info', message, className = '' }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className={`rounded-lg border px-4 py-3 text-sm font-medium ${STYLES[type] || STYLES.info} ${className}`}
    >
      {message}
    </div>
  );
}
