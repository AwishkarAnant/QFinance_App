<script setup>
import { X } from '@lucide/vue';

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '' },
  size: { type: String, default: 'md' },
});
const emit = defineEmits(['close']);

const sizeMap = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-2xl' };
</script>

<template>
  <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 animate-fade-in">
    <div class="w-full glass-card p-6 animate-scale-in" :class="sizeMap[size]">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-lg font-semibold text-white">{{ title }}</h3>
        <button @click="emit('close')" class="text-zinc-500 hover:text-zinc-200">
          <X :size="20" />
        </button>
      </div>
      <slot />
    </div>
  </div>
</template>
