<template>
  <div v-if="row.deleted_at" class="text-grey">удалено</div>
  <div v-else>
    <q-btn flat round dense icon="edit" color="primary" @click="$emit('edit', row)">
      <q-tooltip>Изменить</q-tooltip>
    </q-btn>
    <q-btn flat round dense icon="delete" color="negative" @click="$emit('remove', row)">
      <q-tooltip>Удалить</q-tooltip>
    </q-btn>
  </div>
</template>

<script setup>
defineProps({ row: { type: Object, required: true } });
defineEmits(['edit', 'remove']);
</script>
