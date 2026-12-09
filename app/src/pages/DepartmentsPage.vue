<template>
  <q-page padding>
    <div class="row items-center q-mb-md q-gutter-md">
      <div class="text-h5">Отделы</div>
      <q-space />
      <q-select
        v-model="filterOrg"
        :options="orgFilterOptions"
        emit-value
        map-options
        outlined
        dense
        label="Организация"
        style="min-width: 240px"
        @update:model-value="load"
      />
      <q-toggle v-model="showDeleted" label="Показывать удалённые" @update:model-value="load" />
      <q-btn color="primary" icon="add" label="Добавить" no-caps @click="openCreate" />
    </div>

    <q-table
      :rows="rows"
      :columns="columns"
      row-key="id"
      :loading="loading"
      no-data-label="Отделов пока нет"
      :pagination="{ rowsPerPage: 20 }"
      :table-row-class-fn="(row) => (row.deleted_at ? 'deleted-row' : '')"
    >
      <template #body-cell-actions="props">
        <q-td :props="props" auto-width>
          <ActionButtons :row="props.row" @edit="openEdit" @remove="askRemove" />
        </q-td>
      </template>
    </q-table>

    <q-dialog v-model="dialog" persistent>
      <q-card style="min-width: 460px">
        <q-form @submit="save">
        <q-card-section class="text-h6">
          {{ form.id ? 'Изменить отдел' : 'Новый отдел' }}
        </q-card-section>
        <q-card-section class="q-gutter-md">
          <q-banner v-if="!orgOptions.length" rounded class="bg-orange-2 text-black">
            Организаций пока нет. Сначала создайте организацию на вкладке «Организации».
          </q-banner>
          <q-select
            v-model="form.organization_id"
            :options="orgOptions"
            emit-value
            map-options
            outlined
            label="Организация"
            lazy-rules
            :rules="[(v) => !!v || 'Выберите организацию']"
            @update:model-value="onOrgChange"
          />
          <q-select
            v-model="form.parent_id"
            :options="parentOptions"
            emit-value
            map-options
            outlined
            clearable
            label="Родительский отдел (необязательно)"
            :disable="!form.organization_id"
          />
          <q-input v-model="form.name" label="Наименование" outlined lazy-rules :rules="[required]" />
          <q-input v-model="form.comment" label="Комментарий" outlined type="textarea" autogrow />
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="Отмена" no-caps v-close-popup />
          <q-btn color="primary" label="Сохранить" no-caps type="submit" :loading="saving" />
        </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { Dialog, Notify } from 'quasar';
import api from '../api.js';
import ActionButtons from '../components/ActionButtons.vue';

const columns = [
  { name: 'id', label: 'ID', field: 'id', align: 'left', sortable: true },
  { name: 'organization', label: 'Организация', field: 'organization_name', align: 'left', sortable: true },
  { name: 'name', label: 'Наименование', field: 'name', align: 'left', sortable: true },
  { name: 'parent', label: 'Родительский отдел', field: (r) => r.parent_name || '—', align: 'left' },
  { name: 'comment', label: 'Комментарий', field: 'comment', align: 'left' },
  { name: 'actions', label: '', field: 'id' },
];

const rows = ref([]);
const organizations = ref([]);
const allDepartments = ref([]); // активные отделы, нужны для выбора родителя
const loading = ref(false);
const showDeleted = ref(true);
const filterOrg = ref(null);
const dialog = ref(false);
const saving = ref(false);
const form = ref({});

const required = (v) => !!(v && v.trim()) || 'Обязательное поле';

const orgOptions = computed(() => organizations.value.map((o) => ({ label: o.name, value: o.id })));
const orgFilterOptions = computed(() => [{ label: 'Все организации', value: null }, ...orgOptions.value]);

// В родители можно выбрать активные отделы той же организации, кроме самого себя.
// Вложенные отделы редактируемого отдела сервер отклонит сам.
const parentOptions = computed(() =>
  allDepartments.value
    .filter((d) => d.organization_id === form.value.organization_id && d.id !== form.value.id)
    .map((d) => ({ label: d.name, value: d.id })),
);

async function load() {
  loading.value = true;
  try {
    const params = { includeDeleted: showDeleted.value };
    if (filterOrg.value) params.organizationId = filterOrg.value;
    const [deps, orgs, active] = await Promise.all([
      api.get('/departments', { params }),
      api.get('/organizations'),
      api.get('/departments'),
    ]);
    rows.value = deps.data;
    organizations.value = orgs.data;
    allDepartments.value = active.data;
  } catch {
    // ошибку уже показал перехватчик в api.js
  } finally {
    loading.value = false;
  }
}

function onOrgChange() {
  form.value.parent_id = null;
}

function openCreate() {
  form.value = { organization_id: filterOrg.value, parent_id: null, name: '', comment: '' };
  dialog.value = true;
}

function openEdit(row) {
  form.value = {
    id: row.id,
    organization_id: row.organization_id,
    parent_id: row.parent_id,
    name: row.name,
    comment: row.comment || '',
  };
  dialog.value = true;
}

async function save() {
  saving.value = true;
  try {
    const body = {
      organization_id: form.value.organization_id,
      parent_id: form.value.parent_id || null,
      name: form.value.name,
      comment: form.value.comment,
    };
    if (form.value.id) await api.put(`/departments/${form.value.id}`, body);
    else await api.post('/departments', body);
    dialog.value = false;
    Notify.create({ type: 'positive', message: 'Сохранено' });
    await load();
  } catch {
    // ошибку уже показал перехватчик в api.js
  } finally {
    saving.value = false;
  }
}

function askRemove(row) {
  Dialog.create({
    title: 'Удаление',
    message: `Удалить отдел «${row.name}»?`,
    cancel: { label: 'Отмена', flat: true, noCaps: true },
    ok: { label: 'Удалить', color: 'negative', noCaps: true },
  }).onOk(async () => {
    try {
      await api.delete(`/departments/${row.id}`);
      Notify.create({ type: 'positive', message: 'Отдел удалён' });
      await load();
    } catch {
      // ошибку уже показал перехватчик в api.js
    }
  });
}

onMounted(load);
</script>
