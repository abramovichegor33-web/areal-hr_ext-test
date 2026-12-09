# HR-система

Веб-приложение для учёта сотрудников в нескольких организациях. Учебный проект.

## Инструменты

- ОС: macOS, Docker Desktop
- IDE: Visual Studio Code
- PostgreSQL 17 в Docker-контейнере
- Backend: Node.js 22, NestJS 10
- Frontend: Vue 3.5, Quasar, Vite
- Схема БД: Draw.io
- Документация: VitePress
- Git + GitHub

## Структура

```
api/          backend (NestJS), внутри migrations/ для миграций БД
app/          frontend (Vue + Quasar)
containers/   Dockerfile для api и app
docs/         документация и схема БД
```

В корне лежат `.env.example`, `docker-compose.yml` и этот README.
Настоящий `.env` в репозиторий не попадает.

## Схема БД

Файл `docs/db-schema.drawio`, картинка ниже.

![Схема БД](docs/db-schema.png)

Что стоит знать:
- почти во всех таблицах есть поле `deleted_at`: при удалении запись только помечается, из базы не пропадает (кроме `change_history`, историю не удаляем);
- у отделов есть `parent_id`, так получается вложенность;
- сканов паспорта у сотрудника может быть несколько, поэтому они лежат в отдельной таблице `files`;
- пароли в `users` хранятся как хеш Argon2id.

## Запуск для разработки

1. Создать `.env` из шаблона: `cp .env.example .env`
2. Поднять базу: `docker compose up -d db`
3. Backend:
   ```
   cd api
   npm install
   npm run migrate:up
   npm run start:dev
   ```
   API будет на http://localhost:3000/api
4. Frontend (в другом терминале):
   ```
   cd app
   npm install
   npm run dev
   ```
   Приложение будет на http://localhost:5173

## REST API (неделя 2)

Для `organizations`, `departments`, `positions`:

| Метод | Адрес | Что делает |
|---|---|---|
| GET | `/api/<ресурс>` | список (`?includeDeleted=true` покажет и удалённые) |
| GET | `/api/<ресурс>/:id` | одна запись |
| POST | `/api/<ресурс>` | создать |
| PUT | `/api/<ресурс>/:id` | изменить |
| DELETE | `/api/<ресурс>/:id` | мягкое удаление (ставится `deleted_at`) |

Для отделов список можно ещё отфильтровать: `?organizationId=1`.

Правила:
- данные проверяются через Joi, при ошибке приходит 400 с понятным текстом;
- организацию нельзя удалить, пока в ней есть отделы, а отдел, пока в нём есть вложенные;
- родительский отдел должен быть из той же организации, отдел нельзя вложить сам в себя или в свой дочерний.

## Проверка работы

Пока backend запущен, в другом терминале можно прогнать автотест API:

```
cd api
npm run test:smoke
```

Он проверяет CRUD, валидацию, мягкое удаление и правила для отделов. В конце пишет, сколько проверок пройдено.
Тест оставляет в БД свои записи с пометкой `deleted_at`, это нормально.

## Если что-то не запускается

- **`role "hr_user" does not exist`**: порт 5432 занят другой базой PostgreSQL на компьютере. В `.env` поменять `POSTGRES_PORT` на 5433 и порт в `DATABASE_URL`, затем `docker compose down -v`, `docker compose up -d db` и снова `npm run migrate:up`.
- **`ECONNREFUSED`**: контейнер с базой не запущен. Проверить `docker ps`, при необходимости `docker compose up -d db` и дождаться запуска.
- **В интерфейсе «Internal server error»**: смотреть ошибку в терминале с backend.

## Git

Основные команды:

- `git clone <url>` скачать репозиторий
- `git status` посмотреть, что изменилось
- `git add <файл>` добавить файл в будущий коммит
- `git commit -m "текст"` сохранить изменения
- `git push` отправить коммиты на GitHub
- `git pull` забрать изменения с GitHub
- `git log --oneline` история коммитов
- `git diff` что именно изменено
- `git branch` список веток
- `git checkout -b <имя>` создать ветку и перейти на неё
- `git merge <ветка>` влить ветку в текущую
- `git restore <файл>` отменить правки в файле

В VS Code то же самое делается во вкладке Source Control (Cmd+Shift+G): там можно выбрать файлы, написать сообщение, нажать Commit и отправить коммиты кнопкой Sync Changes.
