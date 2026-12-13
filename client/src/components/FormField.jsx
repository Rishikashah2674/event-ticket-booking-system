import { useState } from 'react';
import Icon from './Icon';

/**
 * Labelled input with a leading icon. For type="password" a visibility toggle is shown.
 */
export default function FormField({
  id,
  label,
  icon,
  type = 'text',
  invalid = false,
  hint,
  className = '',
  ...inputProps
}) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword && visible ? 'text' : type;
  const hintId = hint ? `${id}-hint` : undefined;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-snow">
        {label}
      </label>
      <div className="relative">
        {icon && (
          <Icon
            name={icon}
            className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted"
          />
        )}
        <input
          id={id}
          type={inputType}
          aria-invalid={invalid || undefined}
          aria-describedby={hintId}
          className={`input py-3 ${icon ? 'pl-11' : ''} ${isPassword ? 'pr-12' : ''} ${
            invalid ? 'border-coral/70 focus:border-coral focus:ring-coral/30' : ''
          }`}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Hide characters' : 'Show characters'}
            aria-pressed={visible}
            className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition hover:bg-white/5 hover:text-snow"
          >
            <Icon name={visible ? 'eyeOff' : 'eye'} className="h-[18px] w-[18px]" />
          </button>
        )}
      </div>
      {hint && (
        <p id={hintId} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
