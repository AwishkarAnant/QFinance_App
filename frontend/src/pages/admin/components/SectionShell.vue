<script setup>
defineProps({
  title: { type: String, required: true },
  icon: { type: [Object, Function], default: null },
});
</script>

<template>
  <div class="glass-card overflow-hidden animate-slide-up">
    <div class="flex items-center justify-between px-4 py-3.5 border-b border-white/5">
      <div class="flex items-center gap-2 text-white font-semibold text-sm">
        <component :is="icon" v-if="icon" :size="16" class="text-accent-purple" />
        {{ title }}
      </div>
      <slot name="right" />
    </div>
    <slot />
  </div>
</template>
