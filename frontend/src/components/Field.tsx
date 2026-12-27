/** Обёртка поля формы: подпись, само поле и текст ошибки под ним. */
import type { ReactNode } from 'react';

interface Props {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

export function Field({ label, htmlFor, error, hint, required, children, className }: Props) {
  return (
    <div className={`field ${error ? 'field--invalid' : ''} ${className ?? ''}`}>
      <label htmlFor={htmlFor} className="field__label">
        {label}
        {required && <span className="field__required"> *</span>}
      </label>
      {children}
      {error ? (
        <div className="field__error" id={`${htmlFor}-error`}>
          {error}
        </div>
      ) : (
        hint && <div className="field__hint">{hint}</div>
      )}
    </div>
  );
}
