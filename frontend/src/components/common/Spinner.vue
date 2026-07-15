<script setup>
const props = defineProps({
  size: { type: [Number, String], default: 24 },
  className: { type: String, default: '' },
});
</script>

<template>
  <div
    class="rounded-full border-2 border-accent-emerald border-t-transparent animate-spin"
    :class="className"
    :style="{ width: `${size}px`, height: `${size}px` }"
  />
</template>
