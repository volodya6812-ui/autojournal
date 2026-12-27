import { getErrorMessage, getFieldErrors } from './errors';

describe('обработка ошибок API', () => {
  it('сервер недоступен', () => {
    expect(getErrorMessage({ status: 'FETCH_ERROR', error: 'Failed to fetch' })).toMatch(/Сервер недоступен/);
  });

  it('берёт сообщение и ошибки полей из ответа backend', () => {
    const error = {
      status: 400,
      data: {
        statusCode: 400,
        error: 'Bad Request',
        message: 'Ошибка валидации: Укажите марку',
        details: [{ field: 'brand', message: 'Укажите марку' }],
      },
    };
    expect(getErrorMessage(error)).toBe('Ошибка валидации: Укажите марку');
    expect(getFieldErrors(error)).toEqual({ brand: 'Укажите марку' });
  });
});
