/** Напоминания одного автомобиля: список, добавление, отметка о выполнении, удаление. */
import { useState, type FormEvent } from 'react';
import { getErrorMessage } from '../../api/errors';
import {
  useCreateReminderMutation,
  useDeleteReminderMutation,
  useGetRemindersQuery,
  useUpdateReminderMutation,
} from '../../api/remindersApi';
import { useAppDispatch } from '../../app/hooks';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Field } from '../../components/Field';
import { Icon } from '../../components/Icon';
import { Loader } from '../../components/Loader';
import { hasErrors, type FormErrors } from '../../utils/validation';
import { notify } from '../notifications/notificationsSlice';
import { emptyReminderForm, validateReminder, type ReminderFormValues } from './reminderValidation';
import { describeDue } from './UpcomingReminders';

export function CarReminders({ carId }: { carId: number }) {
  const [showDone, setShowDone] = useState(false);
  const { data, isLoading, error, refetch } = useGetRemindersQuery({ carId, status: showDone ? 'all' : 'active' });
  const [createReminder, createState] = useCreateReminderMutation();
  const [updateReminder] = useUpdateReminderMutation();
  const [deleteReminder] = useDeleteReminderMutation();
  const dispatch = useAppDispatch();

  const [formOpen, setFormOpen] = useState(false);
  const [values, setValues] = useState<ReminderFormValues>(emptyReminderForm);
  const [errors, setErrors] = useState<FormErrors<ReminderFormValues>>({});

  const change = (field: keyof ReminderFormValues) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setErrors((er) => ({
      ...er,
      [field]: '',
      ...(field === 'dueMileage' || field === 'dueDate' ? { dueDate: '' } : {}),
    }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validateReminder(values);
    setErrors(found);
    if (hasErrors(found)) return;
    try {
      await createReminder({
        carId,
        title: values.title.trim(),
        dueDate: values.dueDate || null,
        dueMileage: values.dueMileage.trim() ? Number(values.dueMileage) : null,
        note: values.note.trim() || null,
      }).unwrap();
      setValues(emptyReminderForm);
      setFormOpen(false);
      dispatch(notify('Напоминание добавлено'));
    } catch {
      /* ошибка показывается ниже */
    }
  };

  const toggleDone = (id: number, isDone: boolean) =>
    updateReminder({ id, data: { isDone } })
      .unwrap()
      .catch((err) => dispatch(notify(getErrorMessage(err), 'error')));

  const remove = (id: number, title: string) => {
    if (!window.confirm(`Удалить напоминание «${title}»?`)) return;
    deleteReminder(id)
      .unwrap()
      .then(() => dispatch(notify('Напоминание удалено')))
      .catch((err) => dispatch(notify(getErrorMessage(err), 'error')));
  };

  return (
    <div>
      <div className="panel__head">
        <h2 className="panel__title">
          <Icon name="bell" /> Плановые работы
        </h2>
        <button type="button" className="btn btn--small btn--soft" onClick={() => setFormOpen((o) => !o)}>
          {formOpen ? 'Скрыть' : '+ Добавить'}
        </button>
      </div>

      {formOpen && (
        <form className="form form--compact" onSubmit={submit} noValidate>
          <ErrorMessage message={createState.error ? getErrorMessage(createState.error) : ''} />
          <Field label="Что сделать" htmlFor="rem-title" error={errors.title} required>
            <input id="rem-title" value={values.title} onChange={change('title')} placeholder="Замена масла" />
          </Field>
          <div className="form__row">
            <Field label="К дате" htmlFor="rem-date" error={errors.dueDate}>
              <input id="rem-date" type="date" value={values.dueDate} onChange={change('dueDate')} />
            </Field>
            <Field label="К пробегу, км" htmlFor="rem-km" error={errors.dueMileage}>
              <input
                id="rem-km"
                inputMode="numeric"
                value={values.dueMileage}
                onChange={change('dueMileage')}
                placeholder="90000"
              />
            </Field>
          </div>
          <Field label="Заметка" htmlFor="rem-note" error={errors.note}>
            <input id="rem-note" value={values.note} onChange={change('note')} />
          </Field>
          <button type="submit" className="btn btn--primary btn--small" disabled={createState.isLoading}>
            {createState.isLoading ? 'Сохраняем…' : 'Сохранить напоминание'}
          </button>
        </form>
      )}

      {isLoading ? (
        <Loader inline />
      ) : error ? (
        <ErrorMessage error={error} onRetry={refetch} />
      ) : !data?.length ? (
        <p className="muted">Напоминаний нет.</p>
      ) : (
        <ul className="reminders">
          {data.map((r) => (
            <li
              key={r.id}
              className={`reminder ${r.overdue ? 'reminder--overdue' : ''} ${r.isDone ? 'reminder--done' : ''}`}
            >
              <button
                type="button"
                className={`reminder__check ${r.isDone ? 'reminder__check--on' : ''}`}
                title={r.isDone ? 'Вернуть в работу' : 'Отметить выполненным'}
                aria-label={r.isDone ? 'Вернуть в работу' : 'Отметить выполненным'}
                onClick={() => toggleDone(r.id, !r.isDone)}
              >
                <Icon name="check" size={14} />
              </button>
              <div className="reminder__body">
                <div className="reminder__title">{r.title}</div>
                <div className="reminder__meta">
                  {describeDue(r)}
                  {r.note && ` · ${r.note}`}
                </div>
              </div>
              {r.overdue && <span className="pill pill--danger">пора</span>}
              <button
                type="button"
                className="icon-btn icon-btn--danger"
                title="Удалить"
                aria-label="Удалить напоминание"
                onClick={() => remove(r.id, r.title)}
              >
                <Icon name="trash" size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <label className="checkbox checkbox--small">
        <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} />
        Показывать выполненные
      </label>
    </div>
  );
}
