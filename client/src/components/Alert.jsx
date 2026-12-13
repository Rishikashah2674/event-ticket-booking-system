import Icon from './Icon';

const STYLES = {
  error: {
    box: 'border-coral/40 bg-coral/10 text-[#FFC2CF]',
    icon: 'alert',
    iconColor: 'text-coral',
  },
  success: {
    box: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-100',
    icon: 'checkCircle',
    iconColor: 'text-emerald-400',
  },
  info: {
    box: 'border-brand/40 bg-brand/10 text-lavender',
    icon: 'info',
    iconColor: 'text-lavender',
  },
};

export default function Alert({ type = 'info', message, className = '', children, onDismiss }) {
  if (!message) return null;
  const style = STYLES[type] || STYLES.info;

  return (
    <div
      role="alert"
      className={`flex animate-fade-up items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${style.box} ${className}`}
    >
      <Icon name={style.icon} className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconColor}`} />
      <div className="flex-1">
        <p>{message}</p>
        {children}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="rounded-md p-0.5 opacity-70 transition hover:opacity-100"
        >
          <Icon name="close" className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
