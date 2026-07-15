<script setup>
import { ScrollText } from '@lucide/vue';
import { usePagedData } from '../../../composables/usePagedData';
import { adminService } from '../../../services/adminService';
import { formatDateTime } from '../../../utils/format';
import Spinner from '../../../components/common/Spinner.vue';
import SectionShell from './SectionShell.vue';
import Pager from './Pager.vue';

const PAGE_SIZE = 20;

const { page, content, totalPages, totalElements, loading, error } = usePagedData((p) =>
  adminService.auditLogs({ page: p, size: PAGE_SIZE })
);
</script>

<template>
  <SectionShell title="Audit Logs" :icon="ScrollText">
    <div v-if="loading" class="flex justify-center py-10"><Spinner /></div>
    <div v-else-if="error" class="px-4 py-6 text-sm text-accent-rose">{{ error }}</div>
    <div v-else-if="content.length === 0" class="px-4 py-10 text-center text-sm text-zinc-500">No audit logs found.</div>
    <div v-else class="overflow-x-auto">
      <table class="w-full">
        <thead>
          <tr>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">User</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Action</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Entity</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Details</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">IP Address</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Date</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="l in content" :key="l.id" class="border-t border-white/5 hover:bg-white/[0.03]">
            <td class="px-4 py-3 text-sm whitespace-nowrap text-zinc-400">{{ l.userEmail || '-' }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap font-medium text-white">{{ l.action }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap text-zinc-400">{{ l.entityName }}{{ l.entityId ? ` #${l.entityId}` : '' }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap text-zinc-500 max-w-xs truncate">{{ l.details || '-' }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap font-mono text-xs text-zinc-500">{{ l.ipAddress || '-' }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap text-zinc-500">{{ formatDateTime(l.createdAt) }}</td>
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
