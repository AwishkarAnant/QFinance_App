<script setup>
import { computed, onMounted, ref } from 'vue';
import {
  Wallet, Landmark, CreditCard, Gauge, TrendingUp, TrendingDown, PiggyBank,
  AlertCircle, ArrowLeftRight, CalendarClock, ArrowUpRight, ArrowDownRight, Receipt,
} from '@lucide/vue';
import {
  Chart as ChartJS, LineElement, PointElement, LinearScale, CategoryScale,
  Filler, Tooltip, Legend, ArcElement,
} from 'chart.js';
import { Line, Doughnut } from 'vue-chartjs';
import { dashboardService } from '../../services/dashboardService';
import Spinner from '../../components/common/Spinner.vue';
import StatCard from '../../components/common/StatCard.vue';
import { formatCurrency, formatDateTime } from '../../utils/format';

ChartJS.register(LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip, Legend, ArcElement);

const CATEGORY_COLORS = ['#10e39c', '#22d3ee', '#a855f7', '#f5b93f', '#fb5878'];

const data = ref(null);
const loading = ref(true);
const error = ref('');

onMounted(() => {
  loading.value = true;
  error.value = '';
  dashboardService
    .get()
    .then((res) => { data.value = res; })
    .catch((err) => { error.value = err.response?.data?.message || 'Failed to load dashboard'; })
    .finally(() => { loading.value = false; });
});

const totalBalance = computed(() => Number(data.value?.savingsBalance || 0) + Number(data.value?.currentBalance || 0));

const categoryTotal = computed(() =>
  (data.value?.categoryDistribution || []).reduce((sum, c) => sum + Number(c.amount || 0), 0)
);

const incomeExpenseChartData = computed(() => ({
  labels: (data.value?.incomeVsExpense || []).map((d) => d.month),
  datasets: [
    {
      label: 'Income',
      data: (data.value?.incomeVsExpense || []).map((d) => d.income),
      borderColor: '#10e39c',
      backgroundColor: 'rgba(16, 227, 156, 0.15)',
      fill: true,
      tension: 0.35,
      pointRadius: 0,
    },
    {
      label: 'Expense',
      data: (data.value?.incomeVsExpense || []).map((d) => d.expense),
      borderColor: '#fb5878',
      backgroundColor: 'rgba(251, 88, 120, 0.15)',
      fill: true,
      tension: 0.35,
      pointRadius: 0,
    },
  ],
}));

const incomeExpenseChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { labels: { color: '#a1a1aa', font: { size: 12 } } },
    tooltip: {
      callbacks: {
        label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`,
      },
    },
  },
  scales: {
    x: { grid: { display: false }, ticks: { color: '#71717a', font: { size: 12 } } },
    y: {
      grid: { color: '#22222f' },
      ticks: { color: '#71717a', font: { size: 12 }, callback: (v) => `${(v / 1000).toFixed(0)}k` },
    },
  },
};

const categoryChartData = computed(() => ({
  labels: (data.value?.categoryDistribution || []).map((c) => c.category),
  datasets: [
    {
      data: (data.value?.categoryDistribution || []).map((c) => c.amount),
      backgroundColor: (data.value?.categoryDistribution || []).map((_, idx) => CATEGORY_COLORS[idx % CATEGORY_COLORS.length]),
      borderColor: '#0f0f17',
      borderWidth: 2,
    },
  ],
}));

const categoryChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '55%',
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx) => `${ctx.label}: ${formatCurrency(ctx.parsed)}`,
      },
    },
  },
};
</script>

<template>
  <div v-if="loading" class="glass-card p-16 flex items-center justify-center">
    <Spinner :size="32" />
  </div>
  <div v-else-if="error" class="glass-card p-6 flex items-center gap-2 text-sm text-accent-rose">
    <AlertCircle :size="16" />
    {{ error }}
  </div>
  <div v-else class="space-y-8">
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-white flex items-center gap-2">
          <Gauge :size="22" class="text-accent-emerald" />
          Dashboard
        </h1>
        <p class="text-sm text-zinc-500 mt-1">Your complete financial overview at a glance.</p>
      </div>
      <router-link to="/transfer" class="btn-primary">
        <ArrowLeftRight :size="16" />
        New Transfer
      </router-link>
    </div>

    <!-- Top stats -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        label="Net Worth"
        :value="formatCurrency(data?.netWorth)"
        :icon="TrendingUp"
        accent="emerald"
        sub="Assets minus liabilities"
      />
      <StatCard
        label="Total Balance"
        :value="formatCurrency(totalBalance)"
        :icon="Wallet"
        accent="cyan"
        sub="Savings + Current"
      />
      <StatCard
        label="Credit Score"
        :value="data?.creditScore ?? '—'"
        :icon="Gauge"
        accent="purple"
        :sub="data?.creditScore >= 750 ? 'Excellent standing' : 'Track your score'"
      />
      <StatCard
        label="Monthly Spending"
        :value="formatCurrency(data?.monthlySpending)"
        :icon="TrendingDown"
        accent="rose"
        :sub="`Income ${formatCurrency(data?.monthlyIncome)}`"
      />
    </div>

    <!-- Secondary stats -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <StatCard label="Loan Outstanding" :value="formatCurrency(data?.loanOutstanding)" :icon="Landmark" accent="amber" />
      <StatCard label="Credit Card Outstanding" :value="formatCurrency(data?.creditCardOutstanding)" :icon="CreditCard" accent="rose" />
      <StatCard
        label="Total Invested"
        :value="formatCurrency(data?.investmentSummary?.totalInvested)"
        :icon="PiggyBank"
        accent="emerald"
        :sub="`${data?.investmentSummary?.fdCount ?? 0} FD · ${data?.investmentSummary?.rdCount ?? 0} RD`"
      />
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <!-- Income vs Expense -->
      <div class="lg:col-span-3 glass-card p-6 animate-slide-up">
        <h2 class="text-lg font-semibold text-white mb-4">Income vs Expense</h2>
        <div v-if="data?.incomeVsExpense?.length" style="height: 280px">
          <Line :data="incomeExpenseChartData" :options="incomeExpenseChartOptions" />
        </div>
        <div v-else class="h-[280px] flex items-center justify-center text-sm text-zinc-500">No trend data yet</div>
      </div>

      <!-- Category distribution -->
      <div class="lg:col-span-2 glass-card p-6 animate-slide-up">
        <h2 class="text-lg font-semibold text-white mb-4">Spending by Category</h2>
        <template v-if="data?.categoryDistribution?.length">
          <div style="height: 220px">
            <Doughnut :data="categoryChartData" :options="categoryChartOptions" />
          </div>
          <div class="space-y-2 mt-2">
            <div v-for="(entry, idx) in data.categoryDistribution" :key="entry.category" class="flex items-center justify-between text-xs">
              <div class="flex items-center gap-2">
                <span class="h-2.5 w-2.5 rounded-full" :style="{ backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }" />
                <span class="text-zinc-400">{{ entry.category }}</span>
              </div>
              <span class="text-zinc-200 font-medium">
                {{ categoryTotal ? ((Number(entry.amount) / categoryTotal) * 100).toFixed(0) : 0 }}%
              </span>
            </div>
          </div>
        </template>
        <div v-else class="h-[220px] flex items-center justify-center text-sm text-zinc-500">No category data yet</div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <!-- Upcoming bills -->
      <div class="lg:col-span-2 glass-card p-6 animate-slide-up">
        <h2 class="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <CalendarClock :size="18" class="text-accent-amber" />
          Upcoming Bills
        </h2>
        <div v-if="data?.upcomingBills?.length" class="space-y-3">
          <div
            v-for="(bill, idx) in data.upcomingBills"
            :key="`${bill.name}-${idx}`"
            class="flex items-center justify-between text-sm border-b border-white/5 pb-3 last:border-0 last:pb-0"
          >
            <div>
              <div class="text-zinc-200 font-medium">{{ bill.name }}</div>
              <div class="text-xs text-zinc-500">{{ bill.type }} · Due {{ bill.dueDate }}</div>
            </div>
            <div class="text-white font-semibold">{{ formatCurrency(bill.amount) }}</div>
          </div>
        </div>
        <div v-else class="py-10 text-center text-sm text-zinc-500">No upcoming bills</div>
      </div>

      <!-- Recent transactions -->
      <div class="lg:col-span-3 glass-card p-6 animate-slide-up">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-lg font-semibold text-white flex items-center gap-2">
            <Receipt :size="18" class="text-accent-cyan" />
            Recent Transactions
          </h2>
          <router-link to="/transactions" class="text-xs text-accent-emerald hover:underline">
            View all
          </router-link>
        </div>
        <div v-if="data?.recentTransactions?.length" class="space-y-3">
          <div
            v-for="txn in data.recentTransactions"
            :key="txn.id"
            class="flex items-center justify-between text-sm border-b border-white/5 pb-3 last:border-0 last:pb-0"
          >
            <div class="flex items-center gap-3">
              <div
                class="h-9 w-9 rounded-xl flex items-center justify-center"
                :class="(txn.txnType || '').toUpperCase() === 'CREDIT' ? 'bg-accent-emerald/10 text-accent-emerald' : 'bg-accent-rose/10 text-accent-rose'"
              >
                <ArrowDownRight v-if="(txn.txnType || '').toUpperCase() === 'CREDIT'" :size="16" />
                <ArrowUpRight v-else :size="16" />
              </div>
              <div>
                <div class="text-zinc-200 font-medium">{{ txn.merchant || txn.payeeName || 'Transaction' }}</div>
                <div class="text-xs text-zinc-500">{{ txn.category || txn.protocol }} · {{ formatDateTime(txn.createdAt) }}</div>
              </div>
            </div>
            <div
              class="font-semibold"
              :class="(txn.txnType || '').toUpperCase() === 'CREDIT' ? 'text-accent-emerald' : 'text-accent-rose'"
            >
              {{ (txn.txnType || '').toUpperCase() === 'CREDIT' ? '+' : '-' }}{{ formatCurrency(txn.amount) }}
            </div>
          </div>
        </div>
        <div v-else class="py-10 text-center text-sm text-zinc-500">No recent transactions</div>
      </div>
    </div>
  </div>
</template>
