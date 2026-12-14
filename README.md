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
- у отделов `parent_id` связан с `departments` составным внешним ключом `(parent_id, organization_id)` — вложить отдел в отдел чужой организации нельзя даже на уровне БД;
- у сотрудников серия и номер паспорта хранятся как `CHAR(4)` и `CHAR(6)` (ровно 4 и 6 цифр);
- сканов паспорта у сотрудника может быть несколько, поэтому они лежат в отдельной таблице `files`;
- в `hr_operations` хранится `created_by` (ссылка на `users.id`), чтобы было видно, кто провёл кадровую операцию;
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

Основные команды в консоли и аналогичные действия в Visual Studio Code (вкладка **Source Control**, `Cmd+Shift+G`):

| Операция | Консоль | VS Code |
|---|---|---|
| Состояние файлов (`status`) | `git status` | Source Control → список **Changes** (изменённые) и **Staged Changes** (подготовленные) |
| Добавить в коммит (`add`) | `git add <файл>` (или `git add .`) | Навести на файл в **Changes** и нажать `+` (**Stage Changes**) |
| Создать коммит (`commit`) | `git commit -m "текст"` | Ввести сообщение в поле сверху и нажать **Commit** (`Cmd+Enter`) |
| Отправить на GitHub (`push`) | `git push` | Нажать **Sync Changes** или меню `...` → **Push** |
| Забрать с GitHub (`pull`) | `git pull` | Меню `...` → **Pull** (или **Sync Changes**) |
| Ветки (`branch`) | `git branch`, `git checkout -b <имя>` | Кликнуть по имени текущей ветки в левом нижнем углу статус-бара → переключить или **Create new branch** |
| История коммитов (`log`) | `git log --oneline` | Source Control → секция **Graph** (или **Commits**) |

Дополнительно в консоли:
- `git clone <url>` — скачать репозиторий
- `git diff` — посмотреть конкретные изменения в файлах
- `git merge <ветка>` — влить ветку в текущую
- `git restore <файл>` — отменить несохранённые правки в файле
