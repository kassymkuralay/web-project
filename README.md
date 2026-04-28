# DayBuddy.kz 🤝

DayBuddy — концепция «друг на день»: сервис, где люди находят напарника для совместного досуга в Алматы.

Слоган: **«Найди друга на день. Без романтики. Только хорошее настроение.»**

Альтернативное название: **BuddyForADay**

---

## Быстрый старт

### Frontend (Angular)

```bash
cd frontend
npm install
npm start
# http://localhost:4200
```

### Backend (Django)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python3 manage.py migrate
python3 manage.py runserver
# http://localhost:8000/api/
```

Примечания:
- Зарегистрированные пользователи автоматически появляются в `People` (карточка Buddy создаётся автоматически).
- Meetups работают через приглашения (invitations): отправляешь invite → человек принимает/отклоняет в Notifications → встреча появляется в Calendar у обоих.
- Возраст хранится в Buddy профиле и редактируется в `Profile` (endpoint: `/api/profile/me/`).
- Аккаунты и посты по умолчанию хранятся в SQLite: `backend/db.sqlite3` (в dev).
- Если раньше вы засидили демо-людей, можно удалить их командой: `python3 manage.py purge_demo --yes`
- `Calendar` (`/my-bookings`) и invitations требуют авторизации и запущенного Django.
- URL бэкенда задаётся в `frontend/src/environments/environment.ts`.
- Postman коллекция: `postman/DayBuddy.postman_collection.json`
- Демонстрация `ngModel` (template-driven forms): `http://localhost:4200/template-form` (после логина)

---

## Стек

| Слой      | Технология                                  |
|-----------|---------------------------------------------|
| Frontend  | Angular 18 · Standalone Components · Signals |
| Styling   | Component CSS (Soft Blue, без градиентов)    |
| Forms     | Reactive Forms                              |
| State     | Angular Signals (без NgRx)                  |
| Backend   | Django 6 · Django REST Framework            |
| Auth      | JWT (Bearer) · Interceptors                 |
| DB        | SQLite (dev) · PostgreSQL (опционально)      |

---

## Структура проекта

```
daybuddy 4/
├── frontend/                    # Angular app
└── backend/                     # Django backend (полностью запускаемый)
    ├── config/                  # Django project settings/urls
    ├── daybuddy/                # Django app (models/serializers/views/urls)
    ├── requirements.txt
    └── manage.py
```

---

## API Endpoints

| Метод | URL | Описание |
|-------|-----|----------|
| POST | `/api/auth/register/` | Регистрация → Bearer token |
| POST | `/api/auth/login/` | Вход → Bearer token |
| GET  | `/api/auth/me/` | Текущий пользователь (auth) |
| POST | `/api/auth/logout/` | Logout (blacklist текущего JWT) |
| GET  | `/api/buddies/` | Список компаньонов |
| GET  | `/api/buddies/?category=sport` | Фильтрация по категории |
| GET  | `/api/buddies/:id/` | Профиль компаньона |
| GET  | `/api/buddies/:id/reviews/` | Отзывы о компаньоне |
| GET/PATCH | `/api/profile/me/` | Мой Buddy профиль (в т.ч. age) |
| GET/POST | `/api/posts/` | Посты (feed) |
| GET/POST | `/api/invitations/` | Приглашения (уведомления) |
| POST | `/api/invitations/:id/respond/` | Принять/отклонить (+reason) |
| GET  | `/api/bookings/` | Мои бронирования (auth) |
| POST | `/api/bookings/` | Создать бронирование (auth) |
| DELETE | `/api/bookings/:id/` | Удалить бронирование (auth) |
| POST | `/api/safety/checkin/` | Ответить на check-in (auth) |
| POST | `/api/safety/sos/` | Отправить SOS сигнал (auth) |
| POST | `/api/reviews/` | Оставить отзыв (auth) |

---

## Ключевые архитектурные решения

### Signals (Angular 18)
```typescript
// Вместо BehaviorSubject — чистые Signals
private _buddies = signal<Buddy[]>([]);
readonly filtered = computed(() =>
  this._activeFilter() === 'all'
    ? this._buddies()
    : this._buddies().filter(b => b.category === this._activeFilter())
);
```

### Safety Check-in (30 минут)
```typescript
// BookingService — через 30 мин после старта сессии
setTimeout(() => {
  this._pendingAlert.set({ type: 'checkin', ... });
}, 30 * 60 * 1000);
// В dev-режиме — 5 секунд для демонстрации
```

### locationType = 'public' (hardcoded)
```typescript
// Booking form — нельзя выбрать приватное место
// Invite → on accept создаются Booking с locationType='public' (default на бэке)
this.invitationService.sendInvite({
  buddyId,
  ...formValue,
});
```

### Auth Guard (functional)
```typescript
const authGuard = () => {
  const auth = inject(AuthService);
  return auth.isLoggedIn() ? true : inject(Router).createUrlTree(['/auth']);
};
```

---

## Соответствие полей Angular ↔ Django

| Angular (camelCase) | Django (snake_case) |
|---------------------|---------------------|
| `trustScore` | `trust_score` |
| `isVerified` | `is_verified` |
| `activityType` | `activity_type` |
| `locationType` | `location_type` |
| `checkinDone` | `checkin_done` |
| `reviewsCount` | `reviews_count` |

Преобразование происходит в `serializers.py` через `to_representation()`.

---

## Safety & Ethics

- Нет слов «Date», «Love», «Romantic» в коде и UI
- `locationType` всегда `'public'` — принудительно на фронте и бэке
- SOS-кнопка логирует SafetyAlert в БД (TODO: Firebase push + SMS)
- Check-in через 30 минут после начала каждой активной сессии
- `is_verified` проверяется командой DayBuddy вручную
