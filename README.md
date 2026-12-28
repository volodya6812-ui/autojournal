# АвтоЖурнал

Веб-приложение для учёта обслуживания автомобиля. Пользователь ведёт список своих автомобилей
и журнал работ по каждому из них: ТО, ремонт, заправки, шины, страховка и другие расходы.
Для плановых работ можно создать напоминания по дате или пробегу, а на странице статистики
видно, сколько и на что тратится в разрезе категорий и месяцев.

Курсовая работа по дисциплине «Web-программирование».

## Скриншоты

| Мои автомобили | Карточка автомобиля |
| --- | --- |
| ![Мои автомобили](docs/screenshots/cars.png) | ![Карточка автомобиля](docs/screenshots/car-details.png) |
| **Журнал: поиск и фильтр** | **Статистика** |
| ![Журнал](docs/screenshots/records-filtered.png) | ![Статистика](docs/screenshots/stats.png) |

Схема базы данных:

![Схема БД](docs/screenshots/er-diagram.png)

## Стек

| Часть | Технологии |
| --- | --- |
| Клиент | React 19, TypeScript, Vite, React Router, Redux Toolkit + RTK Query, Recharts |
| Сервер | Node.js, Fastify 5, TypeScript, Zod (валидация), @fastify/jwt, bcrypt |
| База данных | PostgreSQL, Drizzle ORM, миграции drizzle-kit |
| Документация API | OpenAPI / Swagger UI (`/docs`) |
| Тесты | Vitest, Testing Library (клиент), интеграционные тесты API на встроенном PostgreSQL (PGlite) |

## Возможности

- регистрация и вход по JWT, профиль пользователя (смена имени, email и пароля);
- автомобили: создание, просмотр, изменение, удаление, избранное, поиск по марке/модели/номеру, фильтр по типу топлива;
- журнал обслуживания: записи с категорией, датой, пробегом и стоимостью; поиск по тексту, фильтры по автомобилю,
  категории и периоду, сортировка, постраничный вывод; при добавлении записи пробег автомобиля обновляется автоматически;
- категории расходов: системные (общие для всех) и собственные (создание, изменение, удаление);
- напоминания о плановых работах по дате и/или пробегу с отметкой «выполнено» и подсветкой просроченных;
- статистика: итоговые суммы, расходы по месяцам и по категориям, фильтр по автомобилю и году.

## Сущности и связи

```
users 1──N cars 1──N service_records N──1 categories N──1 users (NULL = системная)
             └──1──N reminders
```

## Структура репозитория

```
autojournal/
├── backend/                 серверная часть (Fastify)
│   ├── drizzle/             SQL-миграции
│   ├── scripts/             локальный PostgreSQL на PGlite (для разработки без Docker)
│   ├── src/
│   │   ├── db/              схема БД, подключение, миграции, демо-данные
│   │   ├── modules/         auth, users, cars, categories, records, reminders, stats
│   │   ├── plugins/         JWT-аутентификация, обработка ошибок
│   │   ├── utils/           ошибки, пароли, общие схемы валидации
│   │   ├── app.ts           сборка приложения
│   │   └── server.ts        точка входа
│   └── tests/               интеграционные тесты API
├── frontend/                клиентская часть (React)
│   └── src/
│       ├── api/             RTK Query: все запросы к backend
│       ├── app/             Redux store и хуки
│       ├── components/      общие компоненты (Layout, Loader, ErrorMessage, Field…)
│       ├── features/        страницы и логика по разделам
│       ├── styles/          стили
│       └── utils/           форматирование и валидация
├── tools/                   скрипты установки и запуска одной командой
├── setup.bat, start.bat     то же для Windows (двойной клик)
└── docker-compose.yml       PostgreSQL в Docker
```

## Быстрый запуск

Нужен только **Node.js 22.12+** (https://nodejs.org, версия LTS). PostgreSQL ставить необязательно: по умолчанию
используется встроенный PostgreSQL (PGlite), данные хранятся в `backend/.pglite-data`.

| | Windows | macOS / Linux |
| --- | --- | --- |
| Первый раз: пакеты, `.env`, миграции, демо-данные | двойной клик по `setup.bat` | `npm run setup` |
| Запуск (база + API + клиент, откроется браузер) | двойной клик по `start.bat` | `npm start` |

Во время настройки можно выбрать свой PostgreSQL или Docker вместо встроенной базы — скрипт спросит адрес, логин
и пароль, проверит подключение и сам создаст базу. Выбрать базу заново: `setup.bat --reset`.
Без вопросов: `npm run setup -- --embedded` или `npm run setup -- --postgres=postgres://user:pass@localhost:5432/autojournal`.

## Ручной запуск

Каждую часть можно запустить отдельно. Нужны **Node.js 22.12+** и **PostgreSQL 14+** (или Docker).
Команды ниже — для PowerShell; в bash вместо `Copy-Item` используйте `cp`.

### 1. База данных

Подойдёт любой из вариантов.

**Docker Compose** (база `autojournal`, пользователь/пароль `postgres`/`postgres`):

```powershell
docker compose up -d
```

**Установленный PostgreSQL:** создайте базу `autojournal` и укажите свои логин и пароль в `backend/.env`.

**Без PostgreSQL и Docker** (только для разработки): встроенный PostgreSQL на PGlite, данные сохраняются
в `backend/.pglite-data`. Запустите в отдельном окне терминала и не закрывайте его:

```powershell
cd backend; npm install; npm run db:local
```

В этом случае в `backend/.env` укажите `DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres`.

### 2. Сервер

```powershell
cd backend
npm install
Copy-Item .env.example .env   # при необходимости поправьте DATABASE_URL и JWT_SECRET
npm run db:migrate            # создать таблицы
npm run db:seed               # (необязательно) демо-пользователь с данными
npm run dev
```

API: http://localhost:3000/api, документация Swagger: http://localhost:3000/docs

### 3. Клиент

```powershell
cd frontend
npm install
npm run dev
```

Приложение: http://localhost:5173. В режиме разработки Vite проксирует запросы `/api` на `http://localhost:3000`.

## Миграции

| Команда (в папке `backend`) | Что делает |
| --- | --- |
| `npm run db:migrate` | применяет к базе все новые миграции из `drizzle/` |
| `npm run db:generate` | после изменения `src/db/schema.ts` создаёт новый файл миграции |
| `npm run db:seed` | пересоздаёт демо-пользователя и его данные |

Миграции: `0000_init.sql` — таблицы, связи и индексы; `0001_system_categories.sql` — системные категории расходов.

## Демо-пользователь

После `npm run db:seed`:

- email: `demo@autojournal.ru`
- пароль: `demo123`

## Переменные окружения

`backend/.env.example`:

| Переменная | Назначение |
| --- | --- |
| `DATABASE_URL` | строка подключения к PostgreSQL |
| `JWT_SECRET` | секрет подписи JWT (не короче 16 символов) |
| `JWT_EXPIRES_IN` | срок жизни токена, например `1d` |
| `HOST`, `PORT` | адрес и порт сервера |
| `CORS_ORIGIN` | адрес клиента, которому разрешены запросы |

`frontend/.env.example`: `VITE_API_URL` — адрес API (по умолчанию `/api`).

## REST API

Все маршруты, кроме `/api/auth/*`, требуют заголовок `Authorization: Bearer <token>`; без него или с
недействительным токеном сервер отвечает `401`. Обращение к чужим данным по подставленному id — `403`.

| Метод и путь | Описание |
| --- | --- |
| `POST /api/auth/register` | регистрация, возвращает `{ token, user }` |
| `POST /api/auth/login` | вход, возвращает `{ token, user }` |
| `GET / PATCH /api/users/me` | профиль текущего пользователя |
| `PUT /api/users/me/password` | смена пароля |
| `GET /api/cars?q=&fuelType=&favorite=` | список автомобилей с поиском и фильтрами |
| `GET / PUT / DELETE /api/cars/:id`, `POST /api/cars` | CRUD автомобилей |
| `PATCH /api/cars/:id/favorite` | избранное |
| `GET /api/records?q=&carId=&categoryId=&dateFrom=&dateTo=&sort=&page=&limit=` | журнал с фильтрами |
| `GET / PUT / DELETE /api/records/:id`, `POST /api/records` | CRUD записей |
| `GET / POST /api/categories`, `PUT / DELETE /api/categories/:id` | категории |
| `GET / POST /api/reminders`, `PATCH / DELETE /api/reminders/:id` | напоминания |
| `GET /api/stats?carId=&year=` | статистика расходов |

Ошибки возвращаются в едином формате:

```json
{ "statusCode": 400, "error": "Bad Request", "message": "Ошибка валидации: Укажите марку",
  "details": [{ "field": "brand", "message": "Укажите марку" }] }
```

## Тесты

```powershell
cd backend;  npm test    # 17 интеграционных тестов API (поднимают PostgreSQL в памяти, внешняя БД не нужна)
cd frontend; npm test    # 13 тестов: валидация форм, обработка ошибок, страница входа, защита маршрутов
```
