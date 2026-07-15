<script setup>
import { Landmark } from '@lucide/vue';
import { usePagedData } from '../../../composables/usePagedData';
import { adminService } from '../../../services/adminService';
import { formatCurrency, maskAccountNumber } from '../../../utils/format';
import Spinner from '../../../components/common/Spinner.vue';
import SectionShell from './SectionShell.vue';
import Pager from './Pager.vue';
import StatusBadge from './StatusBadge.vue';

const PAGE_SIZE = 20;

const { page, content, totalPages, totalElements, loading, error } = usePagedData((p) =>
  adminService.accounts({ page: p, size: PAGE_SIZE })
);
</script>

<template>
  <SectionShell title="Accounts" :icon="Landmark">
    <div v-if="loading" class="flex justify-center py-10"><Spinner /></div>
    <div v-else-if="error" class="px-4 py-6 text-sm text-accent-rose">{{ error }}</div>
    <div v-else-if="content.length === 0" class="px-4 py-10 text-center text-sm text-zinc-500">No accounts found.</div>
    <div v-else class="overflow-x-auto">
      <table class="w-full">
        <thead>
          <tr>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Account Number</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Type</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Owner</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Owner Email</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Balance</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Status</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in content" :key="a.id" class="border-t border-white/5 hover:bg-white/[0.03]">
            <td class="px-4 py-3 text-sm whitespace-nowrap font-mono text-xs text-zinc-400">{{ maskAccountNumber(a.accountNumber) }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap text-zinc-200">{{ a.accountType }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap font-medium text-white">{{ a.ownerName }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap text-zinc-400">{{ a.ownerEmail }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap font-medium text-accent-emerald">{{ formatCurrency(a.balance) }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap"><StatusBadge :status="a.status" /></td>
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
