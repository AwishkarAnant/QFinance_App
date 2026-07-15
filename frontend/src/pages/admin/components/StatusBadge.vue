<script setup>
defineProps({ status: { type: String, default: '' } });

const STATUS_BADGE = {
  ACTIVE: 'text-accent-emerald bg-accent-emerald/10 border-accent-emerald/20',
  SUCCESS: 'text-accent-emerald bg-accent-emerald/10 border-accent-emerald/20',
  LOCKED: 'text-accent-rose bg-accent-rose/10 border-accent-rose/20',
  FAILED: 'text-accent-rose bg-accent-rose/10 border-accent-rose/20',
  SUSPENDED: 'text-accent-rose bg-accent-rose/10 border-accent-rose/20',
  PENDING_VERIFICATION: 'text-accent-amber bg-accent-amber/10 border-accent-amber/20',
  PENDING: 'text-accent-amber bg-accent-amber/10 border-accent-amber/20',
  FAILURE: 'text-accent-rose bg-accent-rose/10 border-accent-rose/20',
};
</script>

<template>
  <span v-if="!status" class="text-zinc-500">-</span>
  <span v-else class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border" :class="STATUS_BADGE[status] || 'text-zinc-400 bg-white/5 border-white/10'">
    {{ status }}
  </span>
</template>
