import { createRouter, createWebHistory } from 'vue-router';
import OrganizationsPage from './pages/OrganizationsPage.vue';
import DepartmentsPage from './pages/DepartmentsPage.vue';
import PositionsPage from './pages/PositionsPage.vue';

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/organizations' },
    { path: '/organizations', component: OrganizationsPage },
    { path: '/departments', component: DepartmentsPage },
    { path: '/positions', component: PositionsPage },
  ],
});
