<script setup>
import { ChevronLeft, ChevronRight } from '@lucide/vue';

const props = defineProps({
  page: { type: Number, required: true },
  totalPages: { type: Number, required: true },
  totalElements: { type: Number, required: true },
});
const emit = defineEmits(['prev', 'next']);
</script>

<template>
  <div v-if="totalElements > 0" class="flex items-center justify-between px-4 py-3 border-t border-white/5 text-xs text-zinc-500">
    <span>
      Page {{ page + 1 }} of {{ Math.max(totalPages, 1) }} · {{ totalElements }} total
    </span>
    <div class="flex items-center gap-2">
      <button
        @click="emit('prev')"
        :disabled="page <= 0"
        class="p-1.5 rounded-lg border border-white/10 text-zinc-400 hover:text-zinc-100 hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed"
      >
        <ChevronLeft :size="14" />
      </button>
      <button
        @click="emit('next')"
        :disabled="page + 1 >= totalPages"
        class="p-1.5 rounded-lg border border-white/10 text-zinc-400 hover:text-zinc-100 hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed"
      >
        <ChevronRight :size="14" />
      </button>
    </div>
  </div>
</template>
