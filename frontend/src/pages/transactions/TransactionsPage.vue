<script setup>
import { ref, watch } from 'vue';
import {
  History, Search, Download, ChevronLeft, ChevronRight, ArrowUpRight, ArrowDownRight,
  AlertCircle, Filter,
} from '@lucide/vue';
import { transactionService } from '../../services/transactionService';
import api from '../../services/api';
import Spinner from '../../components/common/Spinner.vue';
import { formatCurrency, formatDateTime } from '../../utils/format';

const TXN_TYPES = ['', 'CREDIT', 'DEBIT'];
const STATUSES = ['', 'SUCCESS', 'PENDING', 'FAILED'];

const statusStyles = {
  SUCCESS: 'text-accent-emerald bg-accent-emerald/10 border-accent-emerald/20',
  PENDING: 'text-accent-amber bg-accent-amber/10 border-accent-amber/20',
  FAILED: 'text-accent-rose bg-accent-rose/10 border-accent-rose/20',
};

const data = ref(null);
const loading = ref(true);
const error = ref('');

const search = ref('');
const txnType = ref('');
const status = ref('');
const page = ref(0);
const size = 15;
const exporting = ref(false);

function load() {
  loading.value = true;
  error.value = '';
  transactionService
    .list({
      page: page.value,
      size,
      search: search.value.trim() || undefined,
      txnType: txnType.value || undefined,
      status: status.value || undefined,
    })
    .then((res) => { data.value = res; })
    .catch((err) => { error.value = err.response?.data?.message || 'Failed to load transactions'; })
    .finally(() => { loading.value = false; });
}

watch([page, txnType, status], load, { immediate: true });

let searchDebounce;
watch(search, () => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    page.value = 0;
    load();
  }, 400);
});

function setTxnType(value) {
  txnType.value = value;
  page.value = 0;
}

function setStatus(value) {
  status.value = value;
  page.value = 0;
}

async function handleExport(format) {
  exporting.value = true;
  try {
    const params = { txnType: txnType.value || undefined, status: status.value || undefined };
    const query = new URLSearchParams({ format, ...Object.fromEntries(Object.entries(params).filter(([, v]) => v)) }).toString();
    const res = await api.get(`/transactions/export?${query}`, { responseType: 'blob' });
    const blob = new Blob([res.data]);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions.${format === 'excel' ? 'xlsx' : format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  } catch {
    error.value = 'Export failed. Please try again.';
  } finally {
    exporting.value = false;
  }
}
</script>

<template>
  <div class="space-y-8">
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-white flex items-center gap-2">
          <History :size="22" class="text-accent-emerald" />
          Transactions
        </h1>
        <p class="text-sm text-zinc-500 mt-1">View, search and export your transaction history.</p>
      </div>
      <div class="flex gap-2">
        <button @click="handleExport('csv')" :disabled="exporting" class="btn-secondary">
          <Download :size="16" />
          CSV
        </button>
        <button @click="handleExport('excel')" :disabled="exporting" class="btn-secondary">
          <Download :size="16" />
          Excel
        </button>
        <button @click="handleExport('pdf')" :disabled="exporting" class="btn-secondary">
          <Download :size="16" />
          PDF
        </button>
      </div>
    </div>

    <div class="glass-card p-4 flex flex-col sm:flex-row gap-3">
      <div class="relative flex-1">
        <Search :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
        <input
          class="input-field pl-10"
          placeholder="Search merchant, payee, remarks…"
          v-model="search"
        />
      </div>
      <div class="flex items-center gap-2">
        <Filter :size="14" class="text-zinc-500 hidden sm:block" />
        <select class="input-field w-auto" :value="txnType" @change="setTxnType($event.target.value)">
          <option v-for="t in TXN_TYPES" :key="t" :value="t">{{ t || 'All Types' }}</option>
        </select>
        <select class="input-field w-auto" :value="status" @change="setStatus($event.target.value)">
          <option v-for="s in STATUSES" :key="s" :value="s">{{ s || 'All Statuses' }}</option>
        </select>
      </div>
    </div>

    <div v-if="loading" class="glass-card p-16 flex items-center justify-center">
      <Spinner :size="32" />
    </div>
    <div v-else-if="error" class="glass-card p-6 flex items-center gap-2 text-sm text-accent-rose">
      <AlertCircle :size="16" />
      {{ error }}
    </div>
    <div v-else-if="!data?.content?.length" class="glass-card p-16 text-center text-sm text-zinc-500">No transactions found.</div>
    <div v-else class="glass-card overflow-hidden animate-slide-up">
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-white/5 text-left text-xs uppercase tracking-wider text-zinc-500">
              <th class="px-5 py-3 font-medium">Date</th>
              <th class="px-5 py-3 font-medium">Description</th>
              <th class="px-5 py-3 font-medium">Category</th>
              <th class="px-5 py-3 font-medium">Type</th>
              <th class="px-5 py-3 font-medium">Status</th>
              <th class="px-5 py-3 font-medium text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="txn in data.content" :key="txn.id" class="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors">
              <td class="px-5 py-3.5 text-zinc-400 whitespace-nowrap">{{ formatDateTime(txn.createdAt) }}</td>
              <td class="px-5 py-3.5">
                <div class="text-zinc-200 font-medium">{{ txn.merchant || txn.payeeName || 'Transaction' }}</div>
                <div v-if="txn.remarks" class="text-xs text-zinc-500">{{ txn.remarks }}</div>
              </td>
              <td class="px-5 py-3.5 text-zinc-400">{{ txn.category || '—' }}</td>
              <td class="px-5 py-3.5">
                <span
                  class="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full border"
                  :class="(txn.txnType || '').toUpperCase() === 'CREDIT' ? 'text-accent-emerald bg-accent-emerald/10 border-accent-emerald/20' : 'text-accent-rose bg-accent-rose/10 border-accent-rose/20'"
                >
                  <ArrowDownRight v-if="(txn.txnType || '').toUpperCase() === 'CREDIT'" :size="11" />
                  <ArrowUpRight v-else :size="11" />
                  {{ txn.txnType }}
                </span>
              </td>
              <td class="px-5 py-3.5">
                <span class="text-[11px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full border" :class="statusStyles[txn.status] || 'text-zinc-400 bg-white/5 border-white/10'">
                  {{ txn.status }}
                </span>
              </td>
              <td
                class="px-5 py-3.5 text-right font-semibold"
                :class="(txn.txnType || '').toUpperCase() === 'CREDIT' ? 'text-accent-emerald' : 'text-accent-rose'"
              >
                {{ (txn.txnType || '').toUpperCase() === 'CREDIT' ? '+' : '-' }}{{ formatCurrency(txn.amount) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="flex items-center justify-between px-5 py-4 border-t border-white/5 text-sm">
        <span class="text-zinc-500">
          Page {{ (data.page ?? 0) + 1 }} of {{ data.totalPages || 1 }} · {{ data.totalElements ?? 0 }} total
        </span>
        <div class="flex items-center gap-2">
          <button
            @click="page = Math.max(page - 1, 0)"
            :disabled="page === 0"
            class="btn-secondary px-3 py-2 disabled:opacity-40"
          >
            <ChevronLeft :size="16" />
          </button>
          <button
            @click="page = data.last ? page : page + 1"
            :disabled="data.last"
            class="btn-secondary px-3 py-2 disabled:opacity-40"
          >
            <ChevronRight :size="16" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
