/** Сообщение об ошибке API с кнопкой повтора запроса. */
import type { SerializedError } from '@reduxjs/toolkit';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { getErrorMessage } from '../api/errors';

interface Props {
  error?: FetchBaseQueryError | SerializedError | null;
  message?: string;
  onRetry?: () => void;
}

export function ErrorMessage({ error, message, onRetry }: Props) {
  const text = message ?? getErrorMessage(error);
  if (!text) return null;
  return (
    <div className="alert alert--error" role="alert">
      <span>{text}</span>
      {onRetry && (
        <button type="button" className="btn btn--small btn--ghost" onClick={onRetry}>
          Повторить
        </button>
      )}
    </div>
  );
}
