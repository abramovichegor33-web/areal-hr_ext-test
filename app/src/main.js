import { createApp } from 'vue';
import { Quasar, Notify, Dialog } from 'quasar';
import quasarLang from 'quasar/lang/ru';
import '@quasar/extras/material-icons/material-icons.css';
import 'quasar/dist/quasar.css';
import './style.css';
import App from './App.vue';
import router from './router.js';

createApp(App)
  .use(Quasar, { plugins: { Notify, Dialog }, lang: quasarLang })
  .use(router)
  .mount('#app');
