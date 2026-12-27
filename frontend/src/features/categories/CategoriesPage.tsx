/**
 * Категории расходов: системные (только просмотр) и свои (создание, изменение, удаление).
 */
import { useState, type FormEvent } from 'react';
import {
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useGetCategoriesQuery,
  useUpdateCategoryMutation,
} from '../../api/categoriesApi';
import { getErrorMessage, getFieldErrors } from '../../api/errors';
import type { Category } from '../../api/types';
import { useAppDispatch } from '../../app/hooks';
import { CategoryBadge } from '../../components/CategoryBadge';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Field } from '../../components/Field';
import { Icon } from '../../components/Icon';
import { Loader } from '../../components/Loader';
import { PageHeader } from '../../components/PageHeader';
import { plural } from '../../utils/format';
import { hasErrors, lengthBetween, type FormErrors } from '../../utils/validation';
import { notify } from '../notifications/notificationsSlice';

interface CategoryForm {
  name: string;
  color: string;
}

export function validateCategory(v: CategoryForm): FormErrors<CategoryForm> {
  return {
    name: lengthBetween(v.name, 2, 60, 'название'),
    color: /^#[0-9a-fA-F]{6}$/.test(v.color) ? '' : 'Цвет в формате #RRGGBB',
  };
}

const EMPTY: CategoryForm = { name: '', color: '#0ea5e9' };

export function CategoriesPage() {
  const { data, isLoading, error, refetch } = useGetCategoriesQuery();
  const [createCategory, createState] = useCreateCategoryMutation();
  const [updateCategory, updateState] = useUpdateCategoryMutation();
  const [deleteCategory] = useDeleteCategoryMutation();
  const dispatch = useAppDispatch();

  const [editing, setEditing] = useState<Category | null>(null);
  const [values, setValues] = useState<CategoryForm>(EMPTY);
  const [errors, setErrors] = useState<FormErrors<CategoryForm>>({});
  const saving = createState.isLoading || updateState.isLoading;
  const saveError = editing ? updateState.error : createState.error;

  const startEdit = (c: Category) => {
    setEditing(c);
    setValues({ name: c.name, color: c.color });
    setErrors({});
  };
  const cancelEdit = () => {
    setEditing(null);
    setValues(EMPTY);
    setErrors({});
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validateCategory(values);
    setErrors(found);
    if (hasErrors(found)) return;
    const data = { name: values.name.trim(), color: values.color };
    try {
      if (editing) await updateCategory({ id: editing.id, data }).unwrap();
      else await createCategory(data).unwrap();
      dispatch(notify(editing ? 'Категория изменена' : 'Категория создана'));
      cancelEdit();
    } catch (err) {
      setErrors((prev) => ({ ...prev, ...getFieldErrors(err as never) }));
    }
  };

  const remove = async (c: Category) => {
    if (!window.confirm(`Удалить категорию «${c.name}»?`)) return;
    try {
      await deleteCategory(c.id).unwrap();
      dispatch(notify('Категория удалена'));
      if (editing?.id === c.id) cancelEdit();
    } catch (err) {
      dispatch(notify(getErrorMessage(err as never), 'error'));
    }
  };

  const system = data?.filter((c) => c.isSystem) ?? [];
  const own = data?.filter((c) => !c.isSystem) ?? [];

  return (
    <>
      <PageHeader
        title="Категории расходов"
        subtitle="Системные категории доступны всем, свои можно создавать и изменять"
      />
      <div className="two-col two-col--even">
        <section className="card">
          {isLoading ? (
            <Loader />
          ) : error ? (
            <ErrorMessage error={error} onRetry={refetch} />
          ) : (
            <>
              <h2 className="section-title">Мои категории</h2>
              {own.length === 0 ? (
                <p className="muted">Своих категорий пока нет — создайте первую в форме справа.</p>
              ) : (
                <ul className="cat-list">
                  {own.map((c) => (
                    <li key={c.id} className={editing?.id === c.id ? 'is-active' : ''}>
                      <CategoryBadge name={c.name} color={c.color} />
                      <span className="muted small">
                        {c.recordsCount ?? 0} {plural(c.recordsCount ?? 0, ['запись', 'записи', 'записей'])}
                      </span>
                      <span className="row-actions">
                        <button
                          type="button"
                          className="icon-btn"
                          title="Изменить"
                          aria-label="Изменить"
                          onClick={() => startEdit(c)}
                        >
                          <Icon name="edit" size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          title="Удалить"
                          aria-label="Удалить"
                          onClick={() => remove(c)}
                        >
                          <Icon name="trash" size={16} />
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <h2 className="section-title">Системные</h2>
              <ul className="cat-list">
                {system.map((c) => (
                  <li key={c.id}>
                    <CategoryBadge name={c.name} color={c.color} />
                    <span className="muted small">
                      {c.recordsCount ?? 0} {plural(c.recordsCount ?? 0, ['запись', 'записи', 'записей'])}
                    </span>
                    <span className="pill">системная</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="card">
          <h2 className="section-title">{editing ? `Изменить «${editing.name}»` : 'Новая категория'}</h2>
          <form className="form" onSubmit={submit} noValidate>
            <ErrorMessage message={saveError ? getErrorMessage(saveError) : ''} />
            <Field label="Название" htmlFor="cat-name" error={errors.name} required>
              <input
                id="cat-name"
                value={values.name}
                maxLength={60}
                onChange={(e) => {
                  setValues((v) => ({ ...v, name: e.target.value }));
                  setErrors((er) => ({ ...er, name: '' }));
                }}
                placeholder="Парковка"
              />
            </Field>
            <Field label="Цвет" htmlFor="cat-color" error={errors.color}>
              <div className="color-row">
                <input
                  id="cat-color"
                  type="color"
                  value={values.color}
                  onChange={(e) => setValues((v) => ({ ...v, color: e.target.value }))}
                />
                <CategoryBadge name={values.name || 'Пример'} color={values.color} />
              </div>
            </Field>
            <div className="form__actions">
              {editing && (
                <button type="button" className="btn btn--ghost" onClick={cancelEdit}>
                  Отмена
                </button>
              )}
              <button type="submit" className="btn btn--primary" disabled={saving}>
                {saving ? 'Сохраняем…' : editing ? 'Сохранить' : 'Создать'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </>
  );
}
