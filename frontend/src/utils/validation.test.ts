import { validateCar } from '../features/cars/carValidation';
import { validateRecord } from '../features/records/recordValidation';
import { validateReminder } from '../features/reminders/reminderValidation';
import { email, money, password } from './validation';

describe('общие проверки', () => {
  it('email', () => {
    expect(email('')).toBe('Введите email');
    expect(email('user@mail')).not.toBe('');
    expect(email('user@mail.ru')).toBe('');
  });

  it('пароль: длина, буквы и цифры', () => {
    expect(password('12345')).toMatch(/не короче/);
    expect(password('123456')).toMatch(/букву/);
    expect(password('abcdef')).toMatch(/цифру/);
    expect(password('abc123')).toBe('');
  });

  it('сумма: запятая как разделитель, не более 2 знаков', () => {
    expect(money('1250,50')).toBe('');
    expect(money('10.999')).not.toBe('');
    expect(money('-5')).not.toBe('');
  });
});

describe('форма автомобиля', () => {
  const valid = {
    brand: 'Kia',
    model: 'Rio',
    year: '2019',
    plateNumber: 'А123ВС68',
    vin: '',
    mileage: '86400',
    fuelType: 'petrol' as const,
  };

  it('корректная форма без ошибок', () => {
    expect(Object.values(validateCar(valid)).filter(Boolean)).toHaveLength(0);
  });

  it('находит ошибки в годе, пробеге и VIN', () => {
    const errors = validateCar({ ...valid, year: '1900', mileage: '-1', vin: 'ABC' });
    expect(errors.year).toBeTruthy();
    expect(errors.mileage).toBeTruthy();
    expect(errors.vin).toBeTruthy();
  });
});

describe('форма записи', () => {
  it('требует автомобиль, категорию, название и стоимость; запрещает будущую дату', () => {
    const errors = validateRecord({
      carId: '',
      categoryId: '',
      title: '',
      date: '2999-01-01',
      mileage: '',
      cost: '',
      serviceCenter: '',
      description: '',
    });
    expect(errors.carId).toBeTruthy();
    expect(errors.categoryId).toBeTruthy();
    expect(errors.title).toBeTruthy();
    expect(errors.cost).toBeTruthy();
    expect(errors.date).toMatch(/будущем/);
    expect(errors.mileage).toBe('');
  });
});

describe('форма напоминания', () => {
  it('нужна дата или пробег', () => {
    expect(validateReminder({ title: 'ТО', dueDate: '', dueMileage: '', note: '' }).dueDate).toBeTruthy();
    expect(validateReminder({ title: 'ТО', dueDate: '', dueMileage: '90000', note: '' }).dueDate).toBe('');
  });
});
