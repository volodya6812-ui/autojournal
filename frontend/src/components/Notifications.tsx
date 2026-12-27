/** Всплывающие уведомления из notificationsSlice. */
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { removed } from '../features/notifications/notificationsSlice';

export function Notifications() {
  const items = useAppSelector((s) => s.notifications);
  const dispatch = useAppDispatch();
  return (
    <div className="toasts" aria-live="polite">
      {items.map((n) => (
        <div key={n.id} className={`toast toast--${n.type}`} onClick={() => dispatch(removed(n.id))}>
          {n.text}
        </div>
      ))}
    </div>
  );
}
