<template>
  <q-page padding>
    <div class="row items-center q-mb-md q-gutter-md">
      <div class="text-h5">Организации</div>
      <q-space />
      <q-toggle v-model="showDeleted" label="Показывать удалённые" @update:model-value="load" />
      <q-btn color="primary" icon="add" label="Добавить" no-caps @click="openCreate" />
    </div>

    <q-table
      :rows="rows"
      :columns="columns"
      row-key="id"
      :loading="loading"
      no-data-label="Организаций пока нет"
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
      <q-card style="min-width: 420px">
        <q-form @submit="save">
        <q-card-section class="text-h6">
          {{ form.id ? 'Изменить организацию' : 'Новая организация' }}
        </q-card-section>
        <q-card-section class="q-gutter-md">
          <q-input v-model="form.name" label="Наименование" outlined autofocus lazy-rules :rules="[required]" />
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
import { onMounted, ref } from 'vue';
import { Dialog, Notify } from 'quasar';
import api from '../api.js';
import ActionButtons from '../components/ActionButtons.vue';

const columns = [
  { name: 'id', label: 'ID', field: 'id', align: 'left', sortable: true },
  { name: 'name', label: 'Наименование', field: 'name', align: 'left', sortable: true },
  { name: 'comment', label: 'Комментарий', field: 'comment', align: 'left' },
  { name: 'actions', label: '', field: 'id' },
];

const rows = ref([]);
const loading = ref(false);
const showDeleted = ref(true);
const dialog = ref(false);
const saving = ref(false);
const form = ref({});

const required = (v) => !!(v && v.trim()) || 'Обязательное поле';

async function load() {
  loading.value = true;
  try {
    const { data } = await api.get('/organizations', { params: { includeDeleted: showDeleted.value } });
    rows.value = data;
  } catch {
    // ошибку уже показал перехватчик в api.js
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  form.value = { name: '', comment: '' };
  dialog.value = true;
}

function openEdit(row) {
  form.value = { id: row.id, name: row.name, comment: row.comment || '' };
  dialog.value = true;
}

async function save() {
  saving.value = true;
  try {
    const body = { name: form.value.name, comment: form.value.comment };
    if (form.value.id) await api.put(`/organizations/${form.value.id}`, body);
    else await api.post('/organizations', body);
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
    message: `Удалить организацию «${row.name}»?`,
    cancel: { label: 'Отмена', flat: true, noCaps: true },
    ok: { label: 'Удалить', color: 'negative', noCaps: true },
  }).onOk(async () => {
    try {
      await api.delete(`/organizations/${row.id}`);
      Notify.create({ type: 'positive', message: 'Организация удалена' });
      await load();
    } catch {
      // ошибку уже показал перехватчик в api.js
    }
  });
}

onMounted(load);
</script>
