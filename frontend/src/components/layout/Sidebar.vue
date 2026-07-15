<script setup>
import {
  LayoutDashboard, ArrowLeftRight, Users, History, PiggyBank,
  CreditCard, Landmark, UserCircle, Bell, ShieldCheck, Wallet,
} from '@lucide/vue';
import { useAuthStore } from '../../stores/auth';

defineProps({ open: { type: Boolean, default: false } });
const emit = defineEmits(['close']);

const authStore = useAuthStore();

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transfer', label: 'Fund Transfer', icon: ArrowLeftRight },
  { to: '/beneficiaries', label: 'Beneficiaries', icon: Users },
  { to: '/transactions', label: 'Transactions', icon: History },
  { to: '/wealth', label: 'Wealth (FD/RD)', icon: PiggyBank },
  { to: '/cards', label: 'Credit Cards', icon: CreditCard },
  { to: '/loans', label: 'Loans', icon: Landmark },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'Profile', icon: UserCircle },
];
</script>

<template>
  <div v-if="open" class="fixed inset-0 bg-black/60 z-30 lg:hidden" @click="emit('close')" />
  <aside
    class="fixed lg:static z-40 top-0 left-0 h-full w-64 bg-base-900 border-r border-white/5 flex flex-col transition-transform duration-300"
    :class="open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'"
  >
    <div class="flex items-center gap-2 px-6 py-6">
      <div class="h-9 w-9 rounded-xl bg-gradient-to-br from-accent-emerald to-accent-cyan flex items-center justify-center">
        <Wallet :size="18" class="text-base-950" />
      </div>
      <span class="text-lg font-bold tracking-tight text-white">Hot Food Bank</span>
    </div>

    <nav class="flex-1 px-3 space-y-1 overflow-y-auto">
      <router-link
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        custom
        v-slot="{ isActive, navigate }"
      >
        <a
          href="#"
          class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors"
          :class="isActive
            ? 'bg-accent-emerald/10 text-accent-emerald border border-accent-emerald/20'
            : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'"
          @click.prevent="navigate(); emit('close')"
        >
          <component :is="item.icon" :size="18" />
          {{ item.label }}
        </a>
      </router-link>

      <router-link
        v-if="authStore.user?.role === 'ADMIN' || authStore.user?.role === 'SUPPORT'"
        to="/admin"
        custom
        v-slot="{ isActive, navigate }"
      >
        <a
          href="#"
          class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors"
          :class="isActive
            ? 'bg-accent-purple/10 text-accent-purple border border-accent-purple/20'
            : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'"
          @click.prevent="navigate(); emit('close')"
        >
          <ShieldCheck :size="18" />
          Admin Panel
        </a>
      </router-link>
    </nav>

    <div class="p-4 text-xs text-zinc-600 border-t border-white/5">
      © {{ new Date().getFullYear() }} Hot Food Net Banking
    </div>
  </aside>
</template>
