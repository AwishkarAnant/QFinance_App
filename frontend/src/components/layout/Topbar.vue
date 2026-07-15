<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Menu, Bell, LogOut, ChevronDown } from '@lucide/vue';
import { useAuthStore } from '../../stores/auth';
import { notificationService } from '../../services/notificationService';

const emit = defineEmits(['menu-click']);

const authStore = useAuthStore();
const router = useRouter();
const unread = ref(0);
const menuOpen = ref(false);
const menuRef = ref(null);

onMounted(() => {
  notificationService.unreadCount().then((d) => { unread.value = d.unread; }).catch(() => {});
  document.addEventListener('mousedown', handleClickOutside);
});

onUnmounted(() => {
  document.removeEventListener('mousedown', handleClickOutside);
});

function handleClickOutside(e) {
  if (menuRef.value && !menuRef.value.contains(e.target)) menuOpen.value = false;
}

async function handleLogout() {
  await authStore.logout();
  router.push('/login');
}
</script>

<template>
  <header class="sticky top-0 z-20 flex items-center justify-between gap-4 px-4 lg:px-8 py-4 bg-base-950/80 backdrop-blur-xl border-b border-white/5">
    <button class="lg:hidden text-zinc-300" @click="emit('menu-click')">
      <Menu :size="22" />
    </button>

    <div class="flex-1" />

    <button
      class="relative p-2 rounded-xl hover:bg-white/5 text-zinc-300"
      @click="router.push('/notifications')"
    >
      <Bell :size="20" />
      <span
        v-if="unread > 0"
        class="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-accent-rose text-[10px] font-bold flex items-center justify-center text-white"
      >
        {{ unread }}
      </span>
    </button>

    <div class="relative" ref="menuRef">
      <button
        class="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-white/5"
        @click="menuOpen = !menuOpen"
      >
        <div class="h-8 w-8 rounded-full bg-gradient-to-br from-accent-purple to-accent-cyan flex items-center justify-center text-xs font-bold text-white">
          {{ authStore.user?.fullName?.charAt(0) ?? 'U' }}
        </div>
        <span class="hidden sm:block text-sm text-zinc-200">{{ authStore.user?.fullName }}</span>
        <ChevronDown :size="14" class="text-zinc-500" />
      </button>

      <div v-if="menuOpen" class="absolute right-0 mt-2 w-48 glass-card p-1.5 animate-scale-in">
        <button
          class="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-zinc-300 hover:bg-white/5"
          @click="menuOpen = false; router.push('/profile')"
        >
          Profile Settings
        </button>
        <button
          class="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-accent-rose hover:bg-white/5"
          @click="handleLogout"
        >
          <LogOut :size="16" /> Logout
        </button>
      </div>
    </div>
  </header>
</template>
