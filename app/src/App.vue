<template>
  <q-layout view="hHh lpR fFf">
    <q-header elevated>
      <q-toolbar>
        <q-toolbar-title>HR-система</q-toolbar-title>
      </q-toolbar>
      <q-tabs align="left" no-caps>
        <q-route-tab to="/organizations" label="Организации" />
        <q-route-tab to="/departments" label="Отделы" />
        <q-route-tab to="/positions" label="Должности" />
      </q-tabs>
    </q-header>

    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>
