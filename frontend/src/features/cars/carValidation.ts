/** Проверка формы автомобиля перед отправкой на сервер. */
import type { CarInput, FuelType } from '../../api/types';
import { integerInRange, lengthBetween, type FormErrors } from '../../utils/validation';

/** Значения формы хранятся строками — так работают управляемые input. */
export interface CarFormValues {
  brand: string;
  model: string;
  year: string;
  plateNumber: string;
  vin: string;
  mileage: string;
  fuelType: FuelType;
}

export const emptyCarForm: CarFormValues = {
  brand: '',
  model: '',
  year: '',
  plateNumber: '',
  vin: '',
  mileage: '',
  fuelType: 'petrol',
};

export function validateCar(v: CarFormValues): FormErrors<CarFormValues> {
  const maxYear = new Date().getFullYear() + 1;
  const plate = v.plateNumber.trim();
  const vin = v.vin.trim().toUpperCase();
  return {
    brand: lengthBetween(v.brand, 1, 60, 'марку'),
    model: lengthBetween(v.model, 1, 60, 'модель'),
    year: integerInRange(v.year, 1950, maxYear, 'год выпуска'),
    mileage: integerInRange(v.mileage, 0, 2_000_000, 'пробег'),
    plateNumber: plate && !/^[0-9A-Za-zА-Яа-яЁё -]{4,15}$/.test(plate) ? 'Госномер: 4–15 символов, буквы и цифры' : '',
    vin: vin && !/^[A-HJ-NPR-Z0-9]{17}$/.test(vin) ? 'VIN: 17 латинских букв и цифр (без I, O, Q)' : '',
  };
}

export function toCarInput(v: CarFormValues): CarInput {
  return {
    brand: v.brand.trim(),
    model: v.model.trim(),
    year: Number(v.year),
    plateNumber: v.plateNumber.trim() || null,
    vin: v.vin.trim().toUpperCase() || null,
    mileage: Number(v.mileage),
    fuelType: v.fuelType,
  };
}
