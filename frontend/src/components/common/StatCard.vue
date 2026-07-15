<script setup>
defineProps({
  label: { type: String, required: true },
  value: { type: [String, Number], required: true },
  icon: { type: [Object, Function], default: null },
  accent: { type: String, default: 'emerald' },
  sub: { type: String, default: '' },
});

const accentMap = {
  emerald: 'text-accent-emerald bg-accent-emerald/10',
  cyan: 'text-accent-cyan bg-accent-cyan/10',
  purple: 'text-accent-purple bg-accent-purple/10',
  amber: 'text-accent-amber bg-accent-amber/10',
  rose: 'text-accent-rose bg-accent-rose/10',
};
</script>

<template>
  <div class="glass-card p-5 flex flex-col gap-3 animate-slide-up">
    <div class="flex items-center justify-between">
      <span class="text-xs font-medium uppercase tracking-wider text-zinc-500">{{ label }}</span>
      <div v-if="icon" class="h-9 w-9 rounded-xl flex items-center justify-center" :class="accentMap[accent]">
        <component :is="icon" :size="16" />
      </div>
    </div>
    <div class="text-2xl font-bold text-white">{{ value }}</div>
    <div v-if="sub" class="text-xs text-zinc-500">{{ sub }}</div>
  </div>
</template>
