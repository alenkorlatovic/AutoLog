import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import { auth } from '../firebase'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/about',
      name: 'about',
      // route level code-splitting
      // this generates a separate chunk (About.[hash].js) for this route
      // which is lazy-loaded when the route is visited.
      component: () => import('../views/AboutView.vue'),
    },
    {
      path: '/vozila',
      name: 'vozila',
      meta: { requiresAuth: true },
      component: () => import('../views/VozilaView.vue'),
    },
    {
      path: '/registracija',
      name: 'registracija',
      component: () => import('../views/RegistracijaView.vue'),
    },
    {
      path: '/prijava',
      name: 'prijava',
      component: () => import('../views/PrijavaView.vue'),
    },
    {
      path: '/vozila/:voziloId/servisi',
      name: 'servisi',
      meta: { requiresAuth: true },
      component: () => import('../views/ServisiView.vue'),
    },
    {
      path: '/troskovi',
      name: 'troskovi',
      component: () => import('../views/TroskoviView.vue'),
      meta: { requiresAuth: true },
    },
  ],
})
router.beforeEach(async (to) => {
  await auth.authStateReady()

  if (to.meta.requiresAuth && !auth.currentUser) {
    return { name: 'prijava' }
  }
})
export default router
