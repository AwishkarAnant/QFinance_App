<script setup>
import { ArrowLeftRight } from '@lucide/vue';
import { usePagedData } from '../../../composables/usePagedData';
import { adminService } from '../../../services/adminService';
import { formatCurrency, formatDateTime, maskAccountNumber } from '../../../utils/format';
import Spinner from '../../../components/common/Spinner.vue';
import SectionShell from './SectionShell.vue';
import Pager from './Pager.vue';
import StatusBadge from './StatusBadge.vue';

const PAGE_SIZE = 20;

const { page, content, totalPages, totalElements, loading, error } = usePagedData((p) =>
  adminService.transactions({ page: p, size: PAGE_SIZE })
);
</script>

<template>
  <SectionShell title="Transactions" :icon="ArrowLeftRight">
    <div v-if="loading" class="flex justify-center py-10"><Spinner /></div>
    <div v-else-if="error" class="px-4 py-6 text-sm text-accent-rose">{{ error }}</div>
    <div v-else-if="content.length === 0" class="px-4 py-10 text-center text-sm text-zinc-500">No transactions found.</div>
    <div v-else class="overflow-x-auto">
      <table class="w-full">
        <thead>
          <tr>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Txn Ref</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Account</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Type</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Amount</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Payee / Merchant</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Category</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Status</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Date</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="t in content" :key="t.id" class="border-t border-white/5 hover:bg-white/[0.03]">
            <td class="px-4 py-3 text-sm whitespace-nowrap font-mono text-xs text-zinc-400">{{ t.txnRef }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap font-mono text-xs">{{ maskAccountNumber(t.accountNumber) }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap text-zinc-200">{{ t.txnType }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap font-medium text-white">{{ formatCurrency(t.amount) }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap text-zinc-400">{{ t.payeeName || t.merchant || '-' }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap text-zinc-400">{{ t.category || '-' }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap"><StatusBadge :status="t.status" /></td>
            <td class="px-4 py-3 text-sm whitespace-nowrap text-zinc-500">{{ formatDateTime(t.createdAt) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <Pager
      :page="page"
      :total-pages="totalPages"
      :total-elements="totalElements"
      @prev="page = Math.max(0, page - 1)"
      @next="page = page + 1"
    />
  </SectionShell>
</template>
