// Проверка API: node scripts/smoke-test.js
// Перед запуском должен работать backend (npm run start:dev).
// Тест создаёт свои записи и удаляет их (мягко, поэтому в БД останутся с пометкой deleted_at).

const port = process.env.API_PORT || 3000;
const BASE = process.env.API_URL || `http://localhost:${port}/api`;

let passed = 0;
let failed = 0;

async function call(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* пустой ответ */
  }
  return { status: res.status, data };
}

function check(name, condition, details = '') {
  if (condition) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.log(`  ✗ ${name} ${details}`);
  }
}

async function main() {
  const suffix = Date.now();

  console.log('Организации');
  let r = await call('POST', '/organizations', { name: `Тест-орг ${suffix}`, comment: 'комментарий' });
  check('создание: 201', r.status === 201, JSON.stringify(r.data));
  const org = r.data;
  check('в ответе есть id и deleted_at = null', org?.id > 0 && org.deleted_at === null);

  r = await call('POST', '/organizations', { comment: 'без названия' });
  check('создание без названия: 400', r.status === 400);

  r = await call('POST', '/organizations', { name: '' });
  check('создание с пустым названием: 400', r.status === 400);

  r = await call('GET', `/organizations/${org.id}`);
  check('чтение одной записи: 200', r.status === 200 && r.data.name === `Тест-орг ${suffix}`);

  r = await call('PUT', `/organizations/${org.id}`, { name: `Тест-орг ${suffix} (изм.)` });
  check('изменение: 200', r.status === 200 && r.data.name.includes('изм.'));

  r = await call('GET', '/organizations/999999');
  check('несуществующая запись: 404', r.status === 404);

  r = await call('GET', '/organizations/abc');
  check('некорректный id: 400', r.status === 400);

  console.log('Должности');
  r = await call('POST', '/positions', { name: `Тест-должность ${suffix}` });
  check('создание: 201', r.status === 201);
  const pos = r.data;

  r = await call('PUT', `/positions/${pos.id}`, { name: `Тест-должность ${suffix} (изм.)` });
  check('изменение: 200', r.status === 200);

  r = await call('DELETE', `/positions/${pos.id}`);
  check('мягкое удаление: 200 и deleted_at заполнен', r.status === 200 && r.data.deleted_at !== null);

  r = await call('GET', '/positions');
  check('в обычном списке удалённой нет', !r.data.some((p) => p.id === pos.id));

  r = await call('GET', '/positions?includeDeleted=true');
  check('со includeDeleted удалённая видна', r.data.some((p) => p.id === pos.id && p.deleted_at));

  r = await call('DELETE', `/positions/${pos.id}`);
  check('повторное удаление: 409', r.status === 409);

  r = await call('PUT', `/positions/${pos.id}`, { name: 'x' });
  check('изменение удалённой: 409', r.status === 409);

  console.log('Отделы');
  r = await call('POST', '/departments', { organization_id: org.id, name: 'Корневой' });
  check('создание корневого: 201', r.status === 201 && r.data.parent_id === null, JSON.stringify(r.data));
  const root = r.data;
  check('в ответе есть название организации', root?.organization_name?.includes('Тест-орг'));

  r = await call('POST', '/departments', { organization_id: org.id, parent_id: root.id, name: 'Дочерний' });
  check('создание вложенного: 201', r.status === 201 && r.data.parent_name === 'Корневой');
  const child = r.data;

  r = await call('POST', '/departments', { organization_id: org.id, parent_id: child.id, name: 'Внук' });
  check('третий уровень вложенности: 201', r.status === 201);
  const grandchild = r.data;

  r = await call('POST', '/departments', { organization_id: 999999, name: 'X' });
  check('несуществующая организация: 400', r.status === 400);

  r = await call('POST', '/departments', { organization_id: org.id, parent_id: 999999, name: 'X' });
  check('несуществующий родитель: 400', r.status === 400);

  const other = (await call('POST', '/organizations', { name: `Другая орг ${suffix}` })).data;
  r = await call('POST', '/departments', { organization_id: other.id, parent_id: root.id, name: 'X' });
  check('родитель из другой организации: 400', r.status === 400);

  r = await call('PUT', `/departments/${root.id}`, { organization_id: org.id, parent_id: root.id, name: 'Корневой' });
  check('отдел сам себе родитель: 400', r.status === 400);

  r = await call('PUT', `/departments/${root.id}`, { organization_id: org.id, parent_id: grandchild.id, name: 'Корневой' });
  check('цикл (родитель — потомок): 400', r.status === 400);

  r = await call('PUT', `/departments/${root.id}`, { organization_id: other.id, name: 'Корневой' });
  check('смена организации при наличии вложенных: 409', r.status === 409);

  r = await call('PUT', `/departments/${child.id}`, { organization_id: org.id, parent_id: root.id, name: 'Дочерний (изм.)' });
  check('изменение: 200', r.status === 200 && r.data.name.includes('изм.'));

  r = await call('GET', `/departments?organizationId=${org.id}`);
  check('фильтр по организации', r.status === 200 && r.data.length === 3);

  r = await call('GET', '/departments?organizationId=abc');
  check('некорректный organizationId: 400', r.status === 400);

  console.log('Удаление с зависимостями');
  r = await call('DELETE', `/departments/${root.id}`);
  check('отдел с вложенными удалить нельзя: 409', r.status === 409);

  r = await call('DELETE', `/organizations/${org.id}`);
  check('организацию с отделами удалить нельзя: 409', r.status === 409);

  for (const d of [grandchild, child, root]) {
    r = await call('DELETE', `/departments/${d.id}`);
    check(`удаление отдела «${d.name}» снизу вверх: 200`, r.status === 200 && r.data.deleted_at !== null);
  }

  r = await call('POST', '/departments', { organization_id: org.id, parent_id: root.id, name: 'X' });
  check('родитель удалён: 400', r.status === 400);

  r = await call('DELETE', `/organizations/${org.id}`);
  check('организация без отделов удаляется: 200', r.status === 200 && r.data.deleted_at !== null);
  await call('DELETE', `/organizations/${other.id}`);

  r = await call('POST', '/departments', { organization_id: org.id, name: 'X' });
  check('отдел в удалённой организации: 400', r.status === 400);

  r = await call('GET', '/organizations?includeDeleted=true');
  check('удалённая организация осталась в БД', r.data.some((o) => o.id === org.id && o.deleted_at));

  console.log(`\nИтого: пройдено ${passed}, провалено ${failed}`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error('Не удалось подключиться к API. Запущен ли backend?', e.message);
  process.exit(1);
});
