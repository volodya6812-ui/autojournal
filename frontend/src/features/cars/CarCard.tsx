/** Карточка автомобиля в списке. */
import { Link } from 'react-router';
import { useToggleFavoriteMutation } from '../../api/carsApi';
import type { Car } from '../../api/types';
import { Icon } from '../../components/Icon';
import { PlateNumber } from '../../components/PlateNumber';
import { FUEL_LABELS } from '../../utils/constants';
import { formatDate, formatKm, formatMoney, plural } from '../../utils/format';

export function CarCard({ car }: { car: Car }) {
  const [toggleFavorite, { isLoading }] = useToggleFavoriteMutation();

  return (
    <article className="car-card">
      <div className="car-card__top">
        <Link to={`/cars/${car.id}`} className="car-card__title">
          {car.brand} {car.model}
        </Link>
        <button
          type="button"
          className={`icon-btn star ${car.isFavorite ? 'star--on' : ''}`}
          onClick={() => toggleFavorite({ id: car.id, isFavorite: !car.isFavorite })}
          disabled={isLoading}
          title={car.isFavorite ? 'Убрать из избранного' : 'В избранное'}
          aria-label={car.isFavorite ? 'Убрать из избранного' : 'Добавить в избранное'}
        >
          <Icon name="star" filled={car.isFavorite} />
        </button>
      </div>
      <div className="car-card__meta">
        <PlateNumber value={car.plateNumber} />
        <span className="chip">{car.year} г.</span>
        <span className="chip">{FUEL_LABELS[car.fuelType]}</span>
      </div>
      <dl className="car-card__stats">
        <div>
          <dt>Пробег</dt>
          <dd>{formatKm(car.mileage)}</dd>
        </div>
        <div>
          <dt>Расходы</dt>
          <dd>{formatMoney(car.totalCost)}</dd>
        </div>
        <div>
          <dt>В журнале</dt>
          <dd>
            {car.recordsCount} {plural(car.recordsCount, ['запись', 'записи', 'записей'])}
          </dd>
        </div>
        <div>
          <dt>Последняя запись</dt>
          <dd>{formatDate(car.lastRecordDate)}</dd>
        </div>
      </dl>
      <div className="car-card__actions">
        <Link to={`/cars/${car.id}`} className="btn btn--small btn--ghost">
          Открыть
        </Link>
        <Link to={`/records/new?carId=${car.id}`} className="btn btn--small btn--soft">
          <Icon name="plus" size={14} /> Запись
        </Link>
      </div>
    </article>
  );
}
