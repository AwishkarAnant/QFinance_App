<script setup>
import { ref } from 'vue';
import { KeyRound, CheckCircle2, XCircle } from '@lucide/vue';
import { usePagedData } from '../../../composables/usePagedData';
import { adminService } from '../../../services/adminService';
import { formatDateTime } from '../../../utils/format';
import Spinner from '../../../components/common/Spinner.vue';
import SectionShell from './SectionShell.vue';
import Pager from './Pager.vue';

const PAGE_SIZE = 20;
const statusFilter = ref('');

const { page, content, totalPages, totalElements, loading, error } = usePagedData(
  (p) => adminService.loginHistory({ page: p, size: PAGE_SIZE, status: statusFilter.value || undefined }),
  [statusFilter]
);

function handleFilterChange(value) {
  page.value = 0;
  statusFilter.value = value;
}
</script>

<template>
  <SectionShell title="Login History" :icon="KeyRound">
    <template #right>
      <select
        class="input-field py-1.5 px-3 text-sm w-40"
        :value="statusFilter"
        @change="handleFilterChange($event.target.value)"
      >
        <option value="">All statuses</option>
        <option value="SUCCESS">Success</option>
        <option value="FAILED">Failed</option>
      </select>
    </template>

    <div v-if="loading" class="flex justify-center py-10"><Spinner /></div>
    <div v-else-if="error" class="px-4 py-6 text-sm text-accent-rose">{{ error }}</div>
    <div v-else-if="content.length === 0" class="px-4 py-10 text-center text-sm text-zinc-500">No login history found.</div>
    <div v-else class="overflow-x-auto">
      <table class="w-full">
        <thead>
          <tr>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Email Attempted</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Device</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">IP Address</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Status</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Failure Reason</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Date</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="h in content"
            :key="h.id"
            class="border-t border-white/5 hover:bg-white/[0.03]"
            :class="h.status !== 'SUCCESS' ? 'bg-accent-rose/[0.03]' : ''"
          >
            <td class="px-4 py-3 text-sm whitespace-nowrap text-zinc-200">{{ h.emailAttempted }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap text-zinc-500 max-w-[12rem] truncate">{{ h.deviceInfo || '-' }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap font-mono text-xs text-zinc-500">{{ h.ipAddress || '-' }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap">
              <span
                class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border"
                :class="h.status !== 'SUCCESS'
                  ? 'text-accent-rose bg-accent-rose/10 border-accent-rose/20'
                  : 'text-accent-emerald bg-accent-emerald/10 border-accent-emerald/20'"
              >
                <XCircle v-if="h.status !== 'SUCCESS'" :size="12" />
                <CheckCircle2 v-else :size="12" />
                {{ h.status }}
              </span>
            </td>
            <td class="px-4 py-3 text-sm whitespace-nowrap text-zinc-500">{{ h.failureReason || '-' }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap text-zinc-500">{{ formatDateTime(h.createdAt) }}</td>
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
