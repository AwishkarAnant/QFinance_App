<script setup>
import { ref } from 'vue';
import { Users, Search } from '@lucide/vue';
import { usePagedData } from '../../../composables/usePagedData';
import { adminService } from '../../../services/adminService';
import Spinner from '../../../components/common/Spinner.vue';
import SectionShell from './SectionShell.vue';
import Pager from './Pager.vue';
import StatusBadge from './StatusBadge.vue';

const PAGE_SIZE = 20;

const search = ref('');
const committedSearch = ref('');

const { page, content, totalPages, totalElements, loading, error } = usePagedData(
  (p) => adminService.users({ page: p, size: PAGE_SIZE, search: committedSearch.value || undefined }),
  [committedSearch]
);

function handleSearch() {
  page.value = 0;
  committedSearch.value = search.value.trim();
}
</script>

<template>
  <SectionShell title="Users" :icon="Users">
    <template #right>
      <form class="relative" @submit.prevent="handleSearch">
        <Search :size="14" class="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
        <input
          class="input-field py-1.5 pl-8 pr-3 text-sm w-52"
          placeholder="Search users…"
          v-model="search"
        />
      </form>
    </template>

    <div v-if="loading" class="flex justify-center py-10"><Spinner /></div>
    <div v-else-if="error" class="px-4 py-6 text-sm text-accent-rose">{{ error }}</div>
    <div v-else-if="content.length === 0" class="px-4 py-10 text-center text-sm text-zinc-500">No users found.</div>
    <div v-else class="overflow-x-auto">
      <table class="w-full">
        <thead>
          <tr>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Customer ID</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Name</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Email</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Phone</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Role</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Credit Score</th>
            <th class="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">Status</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="u in content" :key="u.id" class="border-t border-white/5 hover:bg-white/[0.03]">
            <td class="px-4 py-3 text-sm whitespace-nowrap font-mono text-xs text-zinc-400">{{ u.customerId }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap font-medium text-white">{{ u.fullName }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap text-zinc-400">{{ u.email }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap text-zinc-400">{{ u.phone }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap text-zinc-200">{{ u.role }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap text-zinc-200">{{ u.creditScore ?? '-' }}</td>
            <td class="px-4 py-3 text-sm whitespace-nowrap"><StatusBadge :status="u.status" /></td>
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
