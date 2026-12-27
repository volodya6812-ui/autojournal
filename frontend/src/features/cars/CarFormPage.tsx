/**
 * Создание и редактирование автомобиля (маршруты /cars/new и /cars/:id/edit).
 * Форма управляемая: значения хранятся в состоянии компонента и проверяются до отправки.
 */
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useCreateCarMutation, useGetCarQuery, useUpdateCarMutation } from '../../api/carsApi';
import { getErrorMessage, getFieldErrors } from '../../api/errors';
import { useAppDispatch } from '../../app/hooks';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Field } from '../../components/Field';
import { Loader } from '../../components/Loader';
import { PageHeader } from '../../components/PageHeader';
import { FUEL_OPTIONS } from '../../utils/constants';
import { hasErrors, type FormErrors } from '../../utils/validation';
import { notify } from '../notifications/notificationsSlice';
import { emptyCarForm, toCarInput, validateCar, type CarFormValues } from './carValidation';

export function CarFormPage() {
  const { id } = useParams();
  const carId = id ? Number(id) : null;
  const isEdit = carId !== null;

  const { data: car, isLoading: carLoading, error: carError, refetch } = useGetCarQuery(carId ?? 0, { skip: !isEdit });
  const [createCar, createState] = useCreateCarMutation();
  const [updateCar, updateState] = useUpdateCarMutation();
  const saving = createState.isLoading || updateState.isLoading;
  const saveError = createState.error ?? updateState.error;

  const [values, setValues] = useState<CarFormValues>(emptyCarForm);
  const [errors, setErrors] = useState<FormErrors<CarFormValues>>({});
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  // При редактировании заполняем форму данными автомобиля
  useEffect(() => {
    if (car) {
      setValues({
        brand: car.brand,
        model: car.model,
        year: String(car.year),
        plateNumber: car.plateNumber ?? '',
        vin: car.vin ?? '',
        mileage: String(car.mileage),
        fuelType: car.fuelType,
      });
    }
  }, [car]);

  const change = (field: keyof CarFormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: '' }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validateCar(values);
    setErrors(found);
    if (hasErrors(found)) return;
    try {
      const saved = isEdit
        ? await updateCar({ id: carId, data: toCarInput(values) }).unwrap()
        : await createCar(toCarInput(values)).unwrap();
      dispatch(notify(isEdit ? 'Изменения сохранены' : 'Автомобиль добавлен'));
      navigate(`/cars/${saved.id}`);
    } catch (err) {
      setErrors((prev) => ({ ...prev, ...getFieldErrors(err as never) }));
    }
  };

  if (isEdit && carLoading) return <Loader text="Загружаем данные автомобиля…" />;
  if (isEdit && carError) return <ErrorMessage error={carError} onRetry={refetch} />;

  return (
    <>
      <PageHeader
        title={isEdit ? 'Редактирование автомобиля' : 'Новый автомобиль'}
        backTo={isEdit ? `/cars/${carId}` : '/'}
      />
      <form className="card form form--grid" onSubmit={submit} noValidate>
        <ErrorMessage message={saveError ? getErrorMessage(saveError) : ''} />
        <Field label="Марка" htmlFor="brand" error={errors.brand} required>
          <input id="brand" value={values.brand} onChange={change('brand')} placeholder="Kia" maxLength={60} />
        </Field>
        <Field label="Модель" htmlFor="model" error={errors.model} required>
          <input id="model" value={values.model} onChange={change('model')} placeholder="Rio" maxLength={60} />
        </Field>
        <Field label="Год выпуска" htmlFor="year" error={errors.year} required>
          <input id="year" inputMode="numeric" value={values.year} onChange={change('year')} placeholder="2019" />
        </Field>
        <Field label="Текущий пробег, км" htmlFor="mileage" error={errors.mileage} required>
          <input
            id="mileage"
            inputMode="numeric"
            value={values.mileage}
            onChange={change('mileage')}
            placeholder="86400"
          />
        </Field>
        <Field label="Госномер" htmlFor="plateNumber" error={errors.plateNumber} hint="Например, А123ВС68">
          <input id="plateNumber" value={values.plateNumber} onChange={change('plateNumber')} maxLength={15} />
        </Field>
        <Field label="Тип топлива" htmlFor="fuelType" required>
          <select id="fuelType" value={values.fuelType} onChange={change('fuelType')}>
            {FUEL_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="VIN" htmlFor="vin" error={errors.vin} hint="17 символов, необязательно" className="field--wide">
          <input id="vin" value={values.vin} onChange={change('vin')} maxLength={17} />
        </Field>
        <div className="form__actions">
          <button type="button" className="btn btn--ghost" onClick={() => navigate(-1)}>
            Отмена
          </button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Сохраняем…' : isEdit ? 'Сохранить' : 'Добавить'}
          </button>
        </div>
      </form>
    </>
  );
}
