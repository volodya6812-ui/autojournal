/**
 * Создание и редактирование записи журнала (/records/new, /records/:id/edit).
 * Автомобиль можно предварительно выбрать параметром ?carId=.
 */
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useGetCarsQuery } from '../../api/carsApi';
import { useGetCategoriesQuery } from '../../api/categoriesApi';
import { getErrorMessage, getFieldErrors } from '../../api/errors';
import { useCreateRecordMutation, useGetRecordQuery, useUpdateRecordMutation } from '../../api/recordsApi';
import { useAppDispatch } from '../../app/hooks';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Field } from '../../components/Field';
import { Loader } from '../../components/Loader';
import { PageHeader } from '../../components/PageHeader';
import { formatKm, todayIso } from '../../utils/format';
import { hasErrors, type FormErrors } from '../../utils/validation';
import { notify } from '../notifications/notificationsSlice';
import { emptyRecordForm, toRecordInput, validateRecord, type RecordFormValues } from './recordValidation';

export function RecordFormPage() {
  const { id } = useParams();
  const recordId = id ? Number(id) : null;
  const isEdit = recordId !== null;
  const [searchParams] = useSearchParams();

  const cars = useGetCarsQuery();
  const categories = useGetCategoriesQuery();
  const record = useGetRecordQuery(recordId ?? 0, { skip: !isEdit });
  const [createRecord, createState] = useCreateRecordMutation();
  const [updateRecord, updateState] = useUpdateRecordMutation();
  const saving = createState.isLoading || updateState.isLoading;
  const saveError = createState.error ?? updateState.error;

  const [values, setValues] = useState<RecordFormValues>(() => ({
    ...emptyRecordForm(),
    carId: searchParams.get('carId') ?? '',
  }));
  const [errors, setErrors] = useState<FormErrors<RecordFormValues>>({});
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (record.data) {
      const r = record.data;
      setValues({
        carId: String(r.carId),
        categoryId: String(r.categoryId),
        title: r.title,
        date: r.date,
        mileage: r.mileage === null ? '' : String(r.mileage),
        cost: String(r.cost),
        serviceCenter: r.serviceCenter ?? '',
        description: r.description ?? '',
      });
    }
  }, [record.data]);

  // Если у пользователя один автомобиль — выбираем его сразу
  useEffect(() => {
    if (!isEdit && !values.carId && cars.data?.length === 1) {
      setValues((v) => ({ ...v, carId: String(cars.data![0]!.id) }));
    }
  }, [cars.data, isEdit, values.carId]);

  const selectedCar = cars.data?.find((c) => String(c.id) === values.carId);

  const change =
    (field: keyof RecordFormValues) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setValues((v) => ({ ...v, [field]: e.target.value }));
      setErrors((er) => ({ ...er, [field]: '' }));
    };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validateRecord(values);
    setErrors(found);
    if (hasErrors(found)) return;
    try {
      const data = toRecordInput(values);
      if (isEdit) await updateRecord({ id: recordId, data }).unwrap();
      else await createRecord(data).unwrap();
      dispatch(notify(isEdit ? 'Запись обновлена' : 'Запись добавлена в журнал'));
      navigate(searchParams.get('carId') ? `/cars/${data.carId}` : '/records');
    } catch (err) {
      setErrors((prev) => ({ ...prev, ...getFieldErrors(err as never) }));
    }
  };

  if (cars.isLoading || categories.isLoading || (isEdit && record.isLoading)) return <Loader />;
  const loadError = cars.error ?? categories.error ?? record.error;
  if (loadError)
    return (
      <ErrorMessage
        error={loadError}
        onRetry={() => {
          cars.refetch();
          categories.refetch();
          if (isEdit) record.refetch();
        }}
      />
    );

  if (!cars.data?.length) {
    return (
      <>
        <PageHeader title="Новая запись" backTo="/records" />
        <EmptyState title="Сначала добавьте автомобиль">
          <Link to="/cars/new" className="btn btn--primary">
            Добавить автомобиль
          </Link>
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={isEdit ? 'Редактирование записи' : 'Новая запись в журнале'}
        backTo={isEdit ? '/records' : undefined}
      />
      <form className="card form form--grid" onSubmit={submit} noValidate>
        <ErrorMessage message={saveError ? getErrorMessage(saveError) : ''} />
        <Field label="Автомобиль" htmlFor="carId" error={errors.carId} required>
          <select id="carId" value={values.carId} onChange={change('carId')}>
            <option value="">— выберите —</option>
            {cars.data.map((c) => (
              <option key={c.id} value={c.id}>
                {c.brand} {c.model} {c.plateNumber ? `(${c.plateNumber})` : ''}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Категория" htmlFor="categoryId" error={errors.categoryId} required>
          <select id="categoryId" value={values.categoryId} onChange={change('categoryId')}>
            <option value="">— выберите —</option>
            {categories.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Что сделано" htmlFor="title" error={errors.title} required className="field--wide">
          <input
            id="title"
            value={values.title}
            onChange={change('title')}
            placeholder="Замена масла и масляного фильтра"
            maxLength={120}
          />
        </Field>
        <Field label="Дата" htmlFor="date" error={errors.date} required>
          <input id="date" type="date" value={values.date} max={todayIso()} onChange={change('date')} />
        </Field>
        <Field label="Стоимость, ₽" htmlFor="cost" error={errors.cost} required>
          <input id="cost" inputMode="decimal" value={values.cost} onChange={change('cost')} placeholder="4500" />
        </Field>
        <Field
          label="Пробег, км"
          htmlFor="mileage"
          error={errors.mileage}
          hint={selectedCar ? `Текущий пробег автомобиля: ${formatKm(selectedCar.mileage)}` : 'Необязательно'}
        >
          <input id="mileage" inputMode="numeric" value={values.mileage} onChange={change('mileage')} />
        </Field>
        <Field label="Сервис / место" htmlFor="serviceCenter" error={errors.serviceCenter}>
          <input
            id="serviceCenter"
            value={values.serviceCenter}
            onChange={change('serviceCenter')}
            placeholder="СТО «Мотор»"
            maxLength={120}
          />
        </Field>
        <Field label="Описание" htmlFor="description" error={errors.description} className="field--wide">
          <textarea
            id="description"
            rows={3}
            value={values.description}
            onChange={change('description')}
            maxLength={1000}
          />
        </Field>
        <div className="form__actions">
          <button type="button" className="btn btn--ghost" onClick={() => navigate(-1)}>
            Отмена
          </button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Сохраняем…' : isEdit ? 'Сохранить' : 'Добавить запись'}
          </button>
        </div>
      </form>
    </>
  );
}
