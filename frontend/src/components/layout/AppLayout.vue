<script setup>
import { ref } from 'vue';
import Sidebar from './Sidebar.vue';
import Topbar from './Topbar.vue';

const sidebarOpen = ref(false);
</script>

<template>
  <div class="min-h-screen bg-base-950 text-zinc-100 flex">
    <Sidebar :open="sidebarOpen" @close="sidebarOpen = false" />
    <div class="flex-1 flex flex-col min-w-0">
      <Topbar @menu-click="sidebarOpen = true" />
      <main class="flex-1 p-4 lg:p-8 animate-fade-in">
        <router-view />
      </main>
    </div>
  </div>
</template>
