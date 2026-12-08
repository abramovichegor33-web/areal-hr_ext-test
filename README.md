# HR-система

Веб-приложение для учёта сотрудников в нескольких организациях. Учебный проект.

## Инструменты

- ОС: macOS, Docker Desktop
- IDE: WebStorm
- PostgreSQL 17 в Docker-контейнере
- Backend: Node.js 22, NestJS 10
- Frontend: Vue 3.5, Quasar, Vite
- Схема БД: Draw.io
- Документация: VitePress
- Git + GitHub

## Структура

```
api/          backend, внутри migrations/ для миграций БД
app/          frontend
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


