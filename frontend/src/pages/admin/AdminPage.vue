<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import {
  Users, Landmark, ArrowLeftRight, ShieldCheck, ScrollText, KeyRound,
  Lock, CheckCircle2, XCircle, RefreshCw,
} from '@lucide/vue';
import StatCard from '../../components/common/StatCard.vue';
import Spinner from '../../components/common/Spinner.vue';
import { adminService } from '../../services/adminService';
import UsersTab from './components/UsersTab.vue';
import AccountsTab from './components/AccountsTab.vue';
import TransactionsTab from './components/TransactionsTab.vue';
import AuditLogsTab from './components/AuditLogsTab.vue';
import LoginHistoryTab from './components/LoginHistoryTab.vue';

const TABS = [
  { key: 'users', label: 'Users', icon: Users, component: UsersTab },
  { key: 'accounts', label: 'Accounts', icon: Landmark, component: AccountsTab },
  { key: 'transactions', label: 'Transactions', icon: ArrowLeftRight, component: TransactionsTab },
  { key: 'audit', label: 'Audit Logs', icon: ScrollText, component: AuditLogsTab },
  { key: 'logins', label: 'Login History', icon: KeyRound, component: LoginHistoryTab },
];

const activeTab = ref('users');
const summary = ref(null);
const summaryLoading = ref(true);
const summaryError = ref('');
const refreshKey = ref(0);

function loadSummary() {
  summaryLoading.value = true;
  summaryError.value = '';
  adminService
    .summary()
    .then((data) => { summary.value = data; })
    .catch((err) => { summaryError.value = err.response?.data?.message || 'Failed to load summary'; })
    .finally(() => { summaryLoading.value = false; });
}

onMounted(loadSummary);
watch(refreshKey, loadSummary);

const activeTabDef = computed(() => TABS.find((t) => t.key === activeTab.value));
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between flex-wrap gap-3">
      <div class="flex items-center gap-3">
        <div class="h-11 w-11 rounded-2xl bg-gradient-to-br from-accent-purple to-accent-cyan flex items-center justify-center">
          <ShieldCheck :size="22" class="text-base-950" />
        </div>
        <div>
          <h1 class="text-2xl font-bold text-white">Admin Panel</h1>
          <p class="text-sm text-zinc-500">Manage users, accounts, and monitor system activity</p>
        </div>
      </div>
      <button class="btn-secondary text-sm" @click="refreshKey++">
        <RefreshCw :size="14" />
        Refresh
      </button>
    </div>

    <div v-if="summaryLoading" class="flex justify-center py-10"><Spinner /></div>
    <div v-else-if="summaryError" class="glass-card p-4 text-sm text-accent-rose">{{ summaryError }}</div>
    <div v-else-if="summary" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      <StatCard label="Total Users" :value="summary.totalUsers" :icon="Users" accent="emerald" />
      <StatCard label="Active Users" :value="summary.activeUsers" :icon="CheckCircle2" accent="cyan" />
      <StatCard label="Locked Users" :value="summary.lockedUsers" :icon="Lock" accent="rose" />
      <StatCard label="Total Accounts" :value="summary.totalAccounts" :icon="Landmark" accent="purple" />
      <StatCard label="Txns Today" :value="summary.totalTransactionsToday" :icon="ArrowLeftRight" accent="emerald" />
      <StatCard label="Total Loans" :value="summary.totalLoans" :icon="Landmark" accent="amber" />
      <StatCard label="Total Cards" :value="summary.totalCards" :icon="ShieldCheck" accent="cyan" />
      <StatCard label="Failed Logins (24h)" :value="summary.failedLoginsLast24h" :icon="XCircle" accent="rose" />
    </div>

    <div class="flex items-center gap-2 overflow-x-auto pb-1">
      <button
        v-for="tab in TABS"
        :key="tab.key"
        @click="activeTab = tab.key"
        class="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors"
        :class="activeTab === tab.key
          ? 'bg-accent-purple/10 text-accent-purple border border-accent-purple/20'
          : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5 border border-transparent'"
      >
        <component :is="tab.icon" :size="16" />
        {{ tab.label }}
      </button>
    </div>

    <component :is="activeTabDef.component" :key="`${activeTab}-${refreshKey}`" />
  </div>
</template>
