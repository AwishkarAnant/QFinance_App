import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: () => import('../pages/auth/LoginPage.vue'), meta: { public: true } },
    { path: '/register', name: 'register', component: () => import('../pages/auth/RegisterPage.vue'), meta: { public: true } },
    { path: '/forgot-password', name: 'forgot-password', component: () => import('../pages/auth/ForgotPasswordPage.vue'), meta: { public: true } },

    {
      path: '/',
      component: () => import('../components/layout/AppLayout.vue'),
      children: [
        { path: '', redirect: '/dashboard' },
        { path: 'dashboard', name: 'dashboard', component: () => import('../pages/dashboard/DashboardPage.vue') },
        { path: 'transfer', name: 'transfer', component: () => import('../pages/transfer/TransferPage.vue') },
        { path: 'beneficiaries', name: 'beneficiaries', component: () => import('../pages/beneficiaries/BeneficiariesPage.vue') },
        { path: 'transactions', name: 'transactions', component: () => import('../pages/transactions/TransactionsPage.vue') },
        { path: 'wealth', name: 'wealth', component: () => import('../pages/wealth/WealthPage.vue') },
        { path: 'cards', name: 'cards', component: () => import('../pages/creditcard/CreditCardPage.vue') },
        { path: 'loans', name: 'loans', component: () => import('../pages/loans/LoansPage.vue') },
        { path: 'profile', name: 'profile', component: () => import('../pages/profile/ProfilePage.vue') },
        { path: 'notifications', name: 'notifications', component: () => import('../pages/notifications/NotificationsPage.vue') },
        { path: 'admin', name: 'admin', component: () => import('../pages/admin/AdminPage.vue'), meta: { roles: ['ADMIN', 'SUPPORT'] } },
      ],
    },

    { path: '/:pathMatch(.*)*', redirect: '/dashboard' },
  ],
});

router.beforeEach(async (to) => {
  if (to.meta.public) return true;

  const authStore = useAuthStore();
  await authStore.ensureInitialized();

  if (!authStore.user) {
    return { path: '/login' };
  }

  if (to.meta.roles && !to.meta.roles.includes(authStore.user.role)) {
    return { path: '/dashboard' };
  }

  return true;
});

export default router;
