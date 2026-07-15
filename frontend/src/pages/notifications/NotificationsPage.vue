<script setup>
import { ref, watch } from 'vue';
import {
  Bell, CheckCheck, AlertCircle, Info, AlertTriangle, ShieldAlert, ChevronLeft, ChevronRight,
} from '@lucide/vue';
import { notificationService } from '../../services/notificationService';
import Spinner from '../../components/common/Spinner.vue';
import { formatDateTime } from '../../utils/format';

const TYPE_ICON = {
  INFO: { icon: Info, accent: 'text-accent-cyan bg-accent-cyan/10' },
  WARNING: { icon: AlertTriangle, accent: 'text-accent-amber bg-accent-amber/10' },
  ALERT: { icon: ShieldAlert, accent: 'text-accent-rose bg-accent-rose/10' },
  SUCCESS: { icon: CheckCheck, accent: 'text-accent-emerald bg-accent-emerald/10' },
};

function iconFor(type) {
  return TYPE_ICON[(type || '').toUpperCase()] || { icon: Bell, accent: 'text-accent-purple bg-accent-purple/10' };
}

const data = ref(null);
const loading = ref(true);
const error = ref('');
const page = ref(0);
const size = 20;
const unreadCount = ref(0);
const markingAll = ref(false);

function load() {
  loading.value = true;
  error.value = '';
  notificationService
    .list({ page: page.value, size })
    .then((res) => { data.value = res; })
    .catch((err) => { error.value = err.response?.data?.message || 'Failed to load notifications'; })
    .finally(() => { loading.value = false; });
}

function loadUnread() {
  notificationService
    .unreadCount()
    .then((res) => { unreadCount.value = res?.unread ?? 0; })
    .catch(() => {});
}

watch(page, load, { immediate: true });
loadUnread();

async function handleMarkRead(n) {
  if (n.read) return;
  const item = data.value.content.find((x) => x.id === n.id);
  item.read = true;
  unreadCount.value = Math.max(unreadCount.value - 1, 0);
  try {
    await notificationService.markRead(n.id);
  } catch {
    item.read = false;
    unreadCount.value += 1;
  }
}

async function handleMarkAllRead() {
  markingAll.value = true;
  const prevContent = data.value.content.map((x) => ({ ...x }));
  data.value.content.forEach((x) => { x.read = true; });
  unreadCount.value = 0;
  try {
    await notificationService.markAllRead();
  } catch {
    data.value.content = prevContent;
    loadUnread();
  } finally {
    markingAll.value = false;
  }
}
</script>

<template>
  <div class="space-y-8">
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-white flex items-center gap-2">
          <Bell :size="22" class="text-accent-emerald" />
          Notifications
          <span v-if="unreadCount > 0" class="text-xs font-semibold px-2 py-0.5 rounded-full bg-accent-rose/15 text-accent-rose">
            {{ unreadCount }} new
          </span>
        </h1>
        <p class="text-sm text-zinc-500 mt-1">Stay on top of account activity and alerts.</p>
      </div>
      <button
        @click="handleMarkAllRead"
        :disabled="markingAll || unreadCount === 0"
        class="btn-secondary disabled:opacity-40"
      >
        <CheckCheck :size="16" />
        Mark all as read
      </button>
    </div>

    <div v-if="loading" class="glass-card p-16 flex items-center justify-center">
      <Spinner :size="32" />
    </div>
    <div v-else-if="error" class="glass-card p-6 flex items-center gap-2 text-sm text-accent-rose">
      <AlertCircle :size="16" />
      {{ error }}
    </div>
    <div v-else-if="!data?.content?.length" class="glass-card p-16 text-center text-sm text-zinc-500">
      You're all caught up — no notifications.
    </div>
    <div v-else class="glass-card divide-y divide-white/5 overflow-hidden animate-slide-up">
      <button
        v-for="n in data.content"
        :key="n.id"
        @click="handleMarkRead(n)"
        class="w-full flex items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-white/5"
        :class="!n.read ? 'bg-white/[0.03]' : ''"
      >
        <div class="h-10 w-10 rounded-xl flex items-center justify-center shrink-0" :class="iconFor(n.type).accent">
          <component :is="iconFor(n.type).icon" :size="17" />
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2">
            <span class="text-sm truncate" :class="!n.read ? 'text-white font-semibold' : 'text-zinc-300 font-medium'">
              {{ n.title }}
            </span>
            <span v-if="!n.read" class="h-1.5 w-1.5 rounded-full bg-accent-emerald shrink-0" />
          </div>
          <p class="text-sm text-zinc-500 mt-0.5">{{ n.message }}</p>
          <p class="text-xs text-zinc-600 mt-1">{{ formatDateTime(n.createdAt) }}</p>
        </div>
      </button>

      <div class="flex items-center justify-between px-5 py-4">
        <span class="text-xs text-zinc-500">
          Page {{ (data.page ?? 0) + 1 }} of {{ data.totalPages || 1 }} · {{ data.totalElements ?? 0 }} total
        </span>
        <div class="flex items-center gap-2">
          <button
            @click="page = Math.max(page - 1, 0)"
            :disabled="page === 0"
            class="btn-secondary px-3 py-2 disabled:opacity-40"
          >
            <ChevronLeft :size="16" />
          </button>
          <button
            @click="page = data.last ? page : page + 1"
            :disabled="data.last"
            class="btn-secondary px-3 py-2 disabled:opacity-40"
          >
            <ChevronRight :size="16" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
