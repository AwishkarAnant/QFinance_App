<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import {
  CreditCard, Wallet, CalendarClock, Gift, IndianRupee,
  AlertCircle, CheckCircle2, ShoppingBag, ChevronLeft, ChevronRight,
} from '@lucide/vue';
import { cardService } from '../../services/cardService';
import { accountService } from '../../services/accountService';
import Modal from '../../components/common/Modal.vue';
import Spinner from '../../components/common/Spinner.vue';
import StatCard from '../../components/common/StatCard.vue';

const currency = (value) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(
    Number(value ?? 0)
  );

const formatDate = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatDateTime = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
};

const statusStyles = {
  SUCCESS: 'text-accent-emerald bg-accent-emerald/10',
  COMPLETED: 'text-accent-emerald bg-accent-emerald/10',
  PENDING: 'text-accent-amber bg-accent-amber/10',
  FAILED: 'text-accent-rose bg-accent-rose/10',
  DECLINED: 'text-accent-rose bg-accent-rose/10',
};

const cards = ref([]);
const activeIndex = ref(0);
const loadingCards = ref(true);
const cardsError = ref('');

const transactions = ref([]);
const loadingTxns = ref(false);
const txnsError = ref('');

const accounts = ref([]);

const payOpen = ref(false);
const payAmount = ref('');
const payAccountId = ref('');
const paySubmitting = ref(false);
const payError = ref('');
const paySuccess = ref('');

const activeCard = computed(() => cards.value[activeIndex.value]);

onMounted(() => {
  loadingCards.value = true;
  cardsError.value = '';
  cardService
    .list()
    .then((data) => { cards.value = data || []; })
    .catch((err) => { cardsError.value = err.response?.data?.message || 'Unable to load credit cards'; })
    .finally(() => { loadingCards.value = false; });

  accountService
    .list()
    .then((data) => { accounts.value = data || []; })
    .catch(() => {});
});

watch(activeCard, (card) => {
  if (!card) {
    transactions.value = [];
    return;
  }
  loadingTxns.value = true;
  txnsError.value = '';
  cardService
    .transactions(card.id)
    .then((data) => { transactions.value = data || []; })
    .catch((err) => { txnsError.value = err.response?.data?.message || 'Unable to load recent purchases'; })
    .finally(() => { loadingTxns.value = false; });
}, { immediate: true });

const utilization = computed(() => {
  if (!activeCard.value?.creditLimit || Number(activeCard.value.creditLimit) === 0) return 0;
  return Math.min(100, Math.round((Number(activeCard.value.outstanding ?? 0) / Number(activeCard.value.creditLimit)) * 100));
});

function openPayModal() {
  payError.value = '';
  paySuccess.value = '';
  payAmount.value = activeCard.value?.minimumDue ? String(activeCard.value.minimumDue) : '';
  payAccountId.value = accounts.value[0]?.id ? String(accounts.value[0].id) : '';
  payOpen.value = true;
}

function closePayModal() {
  if (paySubmitting.value) return;
  payOpen.value = false;
}

async function handlePaySubmit() {
  if (!activeCard.value) return;
  payError.value = '';
  paySuccess.value = '';

  if (!payAccountId.value) {
    payError.value = 'Please select an account to pay from';
    return;
  }
  const amountNum = Number(payAmount.value);
  if (!amountNum || amountNum <= 0) {
    payError.value = 'Enter a valid amount';
    return;
  }

  paySubmitting.value = true;
  try {
    const updated = await cardService.payBill(activeCard.value.id, {
      fromAccountId: Number(payAccountId.value),
      amount: amountNum,
    });
    const idx = cards.value.findIndex((c) => c.id === updated.id);
    if (idx !== -1) cards.value[idx] = updated;
    paySuccess.value = 'Payment successful';
    setTimeout(() => { payOpen.value = false; }, 1200);
  } catch (err) {
    payError.value = err.response?.data?.message || 'Payment failed. Please try again.';
  } finally {
    paySubmitting.value = false;
  }
}
</script>

<template>
  <div v-if="loadingCards" class="flex items-center justify-center py-24">
    <Spinner :size="32" />
  </div>
  <div v-else-if="cardsError" class="flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
    <AlertCircle :size="16" />
    {{ cardsError }}
  </div>
  <div v-else-if="!cards.length" class="glass-card p-10 flex flex-col items-center text-center gap-3 animate-fade-in">
    <div class="h-14 w-14 rounded-2xl bg-accent-purple/10 flex items-center justify-center">
      <CreditCard :size="26" class="text-accent-purple" />
    </div>
    <h2 class="text-lg font-semibold text-white">No credit cards found</h2>
    <p class="text-sm text-zinc-500 max-w-sm">
      You don't have any credit cards linked to your account yet.
    </p>
  </div>
  <div v-else class="space-y-6 animate-fade-in">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-white">Credit Cards</h1>
        <p class="text-sm text-zinc-500 mt-1">Manage your cards, bills and rewards</p>
      </div>
      <div v-if="cards.length > 1" class="flex items-center gap-2">
        <button
          class="h-9 w-9 rounded-xl bg-base-800 border border-white/10 text-zinc-300 hover:bg-base-700 flex items-center justify-center disabled:opacity-40"
          @click="activeIndex = Math.max(0, activeIndex - 1)"
          :disabled="activeIndex === 0"
        >
          <ChevronLeft :size="16" />
        </button>
        <span class="text-xs text-zinc-500">
          {{ activeIndex + 1 }} / {{ cards.length }}
        </span>
        <button
          class="h-9 w-9 rounded-xl bg-base-800 border border-white/10 text-zinc-300 hover:bg-base-700 flex items-center justify-center disabled:opacity-40"
          @click="activeIndex = Math.min(cards.length - 1, activeIndex + 1)"
          :disabled="activeIndex === cards.length - 1"
        >
          <ChevronRight :size="16" />
        </button>
      </div>
    </div>

    <div v-if="cards.length > 1" class="flex gap-2 overflow-x-auto pb-1">
      <button
        v-for="(c, idx) in cards"
        :key="c.id"
        @click="activeIndex = idx"
        class="shrink-0 px-4 py-2 rounded-xl text-sm font-medium border transition-colors"
        :class="idx === activeIndex
          ? 'bg-accent-emerald/10 text-accent-emerald border-accent-emerald/20'
          : 'bg-base-800 text-zinc-400 border-white/10 hover:text-zinc-100'"
      >
        {{ c.cardVariant || c.cardType || 'Card' }} · {{ c.cardNumberMasked?.slice(-4) }}
      </button>
    </div>

    <!-- Mock card visual -->
    <div class="relative w-full max-w-md rounded-2xl p-6 bg-gradient-to-br from-accent-purple via-accent-purple to-accent-cyan shadow-glowPurple overflow-hidden">
      <div class="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
      <div class="absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-black/20 blur-2xl" />
      <div class="relative flex items-start justify-between">
        <div>
          <p class="text-xs uppercase tracking-wider text-white/70">{{ activeCard.cardType || 'Credit Card' }}</p>
          <p class="text-sm font-semibold text-white mt-0.5">{{ activeCard.cardVariant || 'Hot Food Bank' }}</p>
        </div>
        <CreditCard :size="28" class="text-white/80" />
      </div>

      <div class="relative mt-8 text-xl tracking-[0.2em] font-mono text-white">
        {{ activeCard.cardNumberMasked }}
      </div>

      <div class="relative mt-6 flex items-end justify-between">
        <div>
          <p class="text-[10px] uppercase tracking-wider text-white/60">Status</p>
          <p class="text-sm font-medium text-white">{{ activeCard.status || '—' }}</p>
        </div>
        <div class="text-right">
          <p class="text-[10px] uppercase tracking-wider text-white/60">Expires</p>
          <p class="text-sm font-medium text-white">
            {{ activeCard.expiryDate
              ? new Date(activeCard.expiryDate).toLocaleDateString('en-IN', { month: '2-digit', year: '2-digit' })
              : '—' }}
          </p>
        </div>
      </div>
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard label="Outstanding" :value="currency(activeCard.outstanding)" :icon="IndianRupee" accent="rose" />
      <StatCard label="Minimum Due" :value="currency(activeCard.minimumDue)" :icon="Wallet" accent="amber" />
      <StatCard label="Bill Due Date" :value="formatDate(activeCard.billDueDate)" :icon="CalendarClock" accent="cyan" />
      <StatCard label="Reward Points" :value="activeCard.rewardPoints ?? 0" :icon="Gift" accent="purple" />
    </div>

    <!-- Limit + pay -->
    <div class="glass-card p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
      <div class="flex-1">
        <div class="flex items-center justify-between text-sm mb-2">
          <span class="text-zinc-400">Credit utilised</span>
          <span class="text-zinc-300 font-medium">
            {{ currency(activeCard.outstanding) }} / {{ currency(activeCard.creditLimit) }}
          </span>
        </div>
        <div class="h-2 rounded-full bg-base-800 overflow-hidden">
          <div
            class="h-full rounded-full"
            :class="utilization > 80 ? 'bg-accent-rose' : utilization > 50 ? 'bg-accent-amber' : 'bg-accent-emerald'"
            :style="{ width: `${utilization}%` }"
          />
        </div>
        <p class="text-xs text-zinc-500 mt-2">
          Available limit: {{ currency(activeCard.availableLimit) }}
        </p>
      </div>
      <button class="btn-primary shrink-0" @click="openPayModal">
        <IndianRupee :size="16" />
        Pay Bill
      </button>
    </div>

    <!-- Transactions -->
    <div class="glass-card p-6">
      <div class="flex items-center gap-2 mb-4">
        <ShoppingBag :size="18" class="text-accent-cyan" />
        <h2 class="text-lg font-semibold text-white">Recent Purchases</h2>
      </div>

      <div v-if="loadingTxns" class="flex items-center justify-center py-10">
        <Spinner :size="24" />
      </div>
      <div v-else-if="txnsError" class="flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
        <AlertCircle :size="16" />
        {{ txnsError }}
      </div>
      <p v-else-if="!transactions.length" class="text-sm text-zinc-500 py-6 text-center">No purchases recorded for this card yet.</p>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="text-left text-xs uppercase tracking-wider text-zinc-500 border-b border-white/5">
              <th class="py-2 pr-4 font-medium">Merchant</th>
              <th class="py-2 pr-4 font-medium">Category</th>
              <th class="py-2 pr-4 font-medium">Date</th>
              <th class="py-2 pr-4 font-medium">Status</th>
              <th class="py-2 pl-4 font-medium text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in transactions" :key="t.id" class="border-b border-white/5 last:border-0">
              <td class="py-3 pr-4 text-zinc-200 font-medium">{{ t.merchant }}</td>
              <td class="py-3 pr-4 text-zinc-400">{{ t.category }}</td>
              <td class="py-3 pr-4 text-zinc-400">{{ formatDateTime(t.createdAt) }}</td>
              <td class="py-3 pr-4">
                <span class="px-2 py-1 rounded-lg text-xs font-medium" :class="statusStyles[t.status] || 'text-zinc-400 bg-white/5'">
                  {{ t.status }}
                </span>
              </td>
              <td class="py-3 pl-4 text-right text-zinc-200 font-semibold">{{ currency(t.amount) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <Modal :open="payOpen" @close="closePayModal" title="Pay Credit Card Bill">
      <form @submit.prevent="handlePaySubmit" class="space-y-4">
        <div v-if="payError" class="flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
          <AlertCircle :size="16" />
          {{ payError }}
        </div>
        <div v-if="paySuccess" class="flex items-center gap-2 text-sm text-accent-emerald bg-accent-emerald/10 border border-accent-emerald/20 rounded-xl px-4 py-3">
          <CheckCircle2 :size="16" />
          {{ paySuccess }}
        </div>

        <div>
          <label class="label-text">Pay From Account</label>
          <select class="input-field" v-model="payAccountId" :disabled="paySubmitting">
            <option value="" disabled>
              Select account
            </option>
            <option v-for="a in accounts" :key="a.id" :value="a.id">
              {{ a.accountType }} · {{ a.accountNumber }} ({{ currency(a.balance) }})
            </option>
          </select>
        </div>

        <div>
          <label class="label-text">Amount</label>
          <div class="relative">
            <IndianRupee :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="number"
              min="1"
              step="0.01"
              required
              class="input-field pl-10"
              placeholder="0.00"
              v-model="payAmount"
              :disabled="paySubmitting"
            />
          </div>
          <div class="flex gap-2 mt-2">
            <button
              type="button"
              class="text-xs text-accent-emerald hover:underline"
              @click="payAmount = String(activeCard.minimumDue ?? '')"
            >
              Minimum due ({{ currency(activeCard.minimumDue) }})
            </button>
            <span class="text-zinc-700">|</span>
            <button
              type="button"
              class="text-xs text-accent-emerald hover:underline"
              @click="payAmount = String(activeCard.outstanding ?? '')"
            >
              Total outstanding ({{ currency(activeCard.outstanding) }})
            </button>
          </div>
        </div>

        <button type="submit" :disabled="paySubmitting" class="btn-primary w-full">
          {{ paySubmitting ? 'Processing…' : 'Confirm Payment' }}
        </button>
      </form>
    </Modal>
  </div>
</template>
