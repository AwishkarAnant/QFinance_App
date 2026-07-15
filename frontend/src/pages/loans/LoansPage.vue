<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import {
  Landmark, Calculator, Home, Car, User, Wallet, AlertCircle, CheckCircle2, Ban, TrendingDown,
} from '@lucide/vue';
import { loanService } from '../../services/loanService';
import { accountService } from '../../services/accountService';
import Modal from '../../components/common/Modal.vue';
import Spinner from '../../components/common/Spinner.vue';
import StatCard from '../../components/common/StatCard.vue';

const LOAN_TYPES = [
  { value: 'PERSONAL', label: 'Personal Loan', icon: User },
  { value: 'HOME', label: 'Home Loan', icon: Home },
  { value: 'CAR', label: 'Car Loan', icon: Car },
];

const currency = (v) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(
    Number(v || 0)
  );

const monthsBetween = (from, to) => {
  const a = new Date(from);
  const b = new Date(to);
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
};

const loans = ref([]);
const accounts = ref([]);
const loadingLoans = ref(true);
const loadError = ref('');

const form = reactive({
  loanType: 'PERSONAL',
  principal: '100000',
  tenureMonths: '12',
  toAccountId: '',
});

const emi = ref(null);
const emiLoading = ref(false);
const emiError = ref('');

const applying = ref(false);
const applyError = ref('');
const applySuccess = ref('');

const forecloseTarget = ref(null);
const forecloseAccountId = ref('');
const forecloseLoading = ref(false);
const forecloseError = ref('');
const forecloseResult = ref(null);

async function loadLoans() {
  loadingLoans.value = true;
  loadError.value = '';
  try {
    const data = await loanService.list();
    loans.value = data || [];
  } catch (err) {
    loadError.value = err.response?.data?.message || 'Failed to load loans';
  } finally {
    loadingLoans.value = false;
  }
}

onMounted(() => {
  loadLoans();
  accountService
    .list()
    .then((data) => {
      accounts.value = data || [];
      if (!form.toAccountId) form.toAccountId = data?.[0]?.id ?? '';
    })
    .catch(() => {});
});

// Debounced live EMI calculation
let emiTimer;
watch([() => form.loanType, () => form.principal, () => form.tenureMonths], () => {
  clearTimeout(emiTimer);
  const principal = Number(form.principal);
  const tenureMonths = Number(form.tenureMonths);
  if (!form.loanType || !principal || principal <= 0 || !tenureMonths || tenureMonths <= 0) {
    emi.value = null;
    emiError.value = '';
    return;
  }
  emiLoading.value = true;
  emiError.value = '';
  emiTimer = setTimeout(() => {
    loanService
      .calculateEmi({ loanType: form.loanType, principal, tenureMonths })
      .then((data) => { emi.value = data; })
      .catch((err) => {
        emi.value = null;
        emiError.value = err.response?.data?.message || 'Could not calculate EMI';
      })
      .finally(() => { emiLoading.value = false; });
  }, 300);
}, { immediate: true });

const activeLoans = computed(() => loans.value.filter((l) => l.status === 'ACTIVE'));
const totalOutstanding = computed(() => activeLoans.value.reduce((sum, l) => sum + Number(l.outstandingBalance || 0), 0));
const totalEmi = computed(() => activeLoans.value.reduce((sum, l) => sum + Number(l.emiAmount || 0), 0));

async function handleApply() {
  applyError.value = '';
  applySuccess.value = '';
  if (!form.toAccountId) {
    applyError.value = 'Please select a disbursement account';
    return;
  }
  applying.value = true;
  try {
    await loanService.apply({
      loanType: form.loanType,
      toAccountId: Number(form.toAccountId),
      principalAmount: Number(form.principal),
      tenureMonths: Number(form.tenureMonths),
    });
    applySuccess.value = 'Loan approved and disbursed successfully.';
    await loadLoans();
  } catch (err) {
    applyError.value = err.response?.data?.message || 'Loan application failed';
  } finally {
    applying.value = false;
  }
}

function openForeclose(loan) {
  forecloseTarget.value = loan;
  forecloseAccountId.value = accounts.value?.[0]?.id ?? '';
  forecloseError.value = '';
  forecloseResult.value = null;
}

function closeForeclose() {
  forecloseTarget.value = null;
  forecloseError.value = '';
  forecloseResult.value = null;
}

const forecloseCharge = computed(() =>
  forecloseTarget.value ? Number(forecloseTarget.value.outstandingBalance || 0) * 0.02 : 0
);
const forecloseTotalPayable = computed(() =>
  forecloseTarget.value ? Number(forecloseTarget.value.outstandingBalance || 0) + forecloseCharge.value : 0
);

async function handleForeclose() {
  if (!forecloseTarget.value || !forecloseAccountId.value) {
    forecloseError.value = 'Please select an account to pay from';
    return;
  }
  forecloseLoading.value = true;
  forecloseError.value = '';
  try {
    const result = await loanService.foreclose(forecloseTarget.value.id, Number(forecloseAccountId.value));
    forecloseResult.value = result;
    await loadLoans();
  } catch (err) {
    forecloseError.value = err.response?.data?.message || 'Foreclosure failed';
  } finally {
    forecloseLoading.value = false;
  }
}

const statusStyles = {
  ACTIVE: 'text-accent-emerald bg-accent-emerald/10 border-accent-emerald/20',
  FORECLOSED: 'text-accent-cyan bg-accent-cyan/10 border-accent-cyan/20',
  CLOSED: 'text-zinc-400 bg-white/5 border-white/10',
};
</script>

<template>
  <div class="space-y-8">
    <div>
      <h1 class="text-2xl font-bold text-white flex items-center gap-2">
        <Landmark :size="22" class="text-accent-emerald" />
        Loans
      </h1>
      <p class="text-sm text-zinc-500 mt-1">Apply for a loan, calculate EMIs, and manage repayments.</p>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <StatCard label="Active Loans" :value="activeLoans.length" :icon="Landmark" accent="emerald" />
      <StatCard label="Total Outstanding" :value="currency(totalOutstanding)" :icon="TrendingDown" accent="amber" />
      <StatCard label="Total Monthly EMI" :value="currency(totalEmi)" :icon="Wallet" accent="cyan" />
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <!-- Apply / EMI calculator -->
      <div class="lg:col-span-2 glass-card p-6 space-y-5 animate-slide-up">
        <div class="flex items-center gap-2">
          <Calculator :size="18" class="text-accent-emerald" />
          <h2 class="text-lg font-semibold text-white">EMI Calculator &amp; Apply</h2>
        </div>

        <div v-if="applyError" class="flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
          <AlertCircle :size="16" />
          {{ applyError }}
        </div>
        <div v-if="applySuccess" class="flex items-center gap-2 text-sm text-accent-emerald bg-accent-emerald/10 border border-accent-emerald/20 rounded-xl px-4 py-3">
          <CheckCircle2 :size="16" />
          {{ applySuccess }}
        </div>

        <form @submit.prevent="handleApply" class="space-y-4">
          <div>
            <label class="label-text">Loan Type</label>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="lt in LOAN_TYPES"
                type="button"
                :key="lt.value"
                @click="form.loanType = lt.value"
                class="flex flex-col items-center gap-1.5 rounded-xl border px-3 py-3 text-xs font-medium transition-all"
                :class="form.loanType === lt.value
                  ? 'border-accent-emerald/60 bg-accent-emerald/10 text-accent-emerald'
                  : 'border-white/10 bg-base-900 text-zinc-400 hover:text-zinc-200 hover:bg-white/5'"
              >
                <component :is="lt.icon" :size="16" />
                {{ lt.label }}
              </button>
            </div>
          </div>

          <div>
            <label class="label-text">Principal Amount</label>
            <input
              type="number"
              min="10000"
              step="1000"
              required
              class="input-field"
              placeholder="100000"
              v-model="form.principal"
            />
          </div>

          <div>
            <label class="label-text">Tenure (months)</label>
            <input
              type="number"
              min="1"
              step="1"
              required
              class="input-field"
              placeholder="12"
              v-model="form.tenureMonths"
            />
          </div>

          <div>
            <label class="label-text">Disbursement Account</label>
            <select required class="input-field" v-model="form.toAccountId">
              <option value="" disabled>
                Select account
              </option>
              <option v-for="acc in accounts" :key="acc.id" :value="acc.id">
                {{ acc.accountType }} · {{ acc.accountNumber }} ({{ currency(acc.balance) }})
              </option>
            </select>
          </div>

          <div class="rounded-xl bg-base-900 border border-white/10 p-4 space-y-2">
            <div v-if="emiLoading" class="flex items-center justify-center py-4">
              <Spinner :size="20" />
            </div>
            <p v-else-if="emiError" class="text-sm text-accent-rose flex items-center gap-2">
              <AlertCircle :size="14" />
              {{ emiError }}
            </p>
            <template v-else-if="emi">
              <div class="flex items-center justify-between text-sm">
                <span class="text-zinc-500">Interest Rate</span>
                <span class="text-zinc-200 font-medium">{{ Number(emi.interestRate).toFixed(2) }}% p.a.</span>
              </div>
              <div class="flex items-center justify-between text-sm">
                <span class="text-zinc-500">Monthly EMI</span>
                <span class="text-white font-semibold">{{ currency(emi.emiAmount) }}</span>
              </div>
              <div class="flex items-center justify-between text-sm">
                <span class="text-zinc-500">Total Interest</span>
                <span class="text-zinc-200 font-medium">{{ currency(emi.totalInterest) }}</span>
              </div>
              <div class="flex items-center justify-between text-sm">
                <span class="text-zinc-500">Total Payable</span>
                <span class="text-zinc-200 font-medium">{{ currency(emi.totalPayable) }}</span>
              </div>
            </template>
            <p v-else class="text-sm text-zinc-500 text-center py-2">
              Enter principal and tenure to preview your EMI
            </p>
          </div>

          <button type="submit" :disabled="applying || !emi" class="btn-primary w-full">
            {{ applying ? 'Submitting…' : 'Apply for Loan' }}
          </button>
        </form>
      </div>

      <!-- Existing loans -->
      <div class="lg:col-span-3 space-y-4">
        <h2 class="text-lg font-semibold text-white">Your Loans</h2>

        <div v-if="loadingLoans" class="glass-card p-10 flex items-center justify-center">
          <Spinner :size="28" />
        </div>
        <div v-else-if="loadError" class="glass-card p-6 flex items-center gap-2 text-sm text-accent-rose">
          <AlertCircle :size="16" />
          {{ loadError }}
        </div>
        <div v-else-if="loans.length === 0" class="glass-card p-10 text-center text-zinc-500 text-sm">
          You have no loans yet. Use the calculator to apply for one.
        </div>
        <div v-else class="space-y-3">
          <div v-for="loan in loans" :key="loan.id" class="glass-card p-5 animate-slide-up">
            <div class="flex items-start justify-between mb-4">
              <div>
                <div class="flex items-center gap-2">
                  <span class="text-white font-semibold">{{ loan.loanType }} Loan</span>
                  <span
                    class="text-[11px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full border"
                    :class="statusStyles[loan.status] || statusStyles.CLOSED"
                  >
                    {{ loan.status }}
                  </span>
                </div>
                <p class="text-xs text-zinc-500 mt-0.5">
                  Principal {{ currency(loan.principalAmount) }} · {{ Number(loan.interestRate).toFixed(2) }}% p.a.
                </p>
              </div>
              <button
                v-if="loan.status === 'ACTIVE'"
                @click="openForeclose(loan)"
                class="flex items-center gap-1.5 text-xs font-medium text-accent-rose hover:bg-accent-rose/10 border border-accent-rose/20 rounded-lg px-3 py-1.5 transition-colors"
              >
                <Ban :size="13" />
                Foreclose
              </button>
            </div>

            <div class="grid grid-cols-3 gap-3">
              <div>
                <div class="text-[11px] uppercase tracking-wider text-zinc-500">Outstanding</div>
                <div class="text-sm font-semibold text-white mt-0.5">
                  {{ currency(loan.outstandingBalance) }}
                </div>
              </div>
              <div>
                <div class="text-[11px] uppercase tracking-wider text-zinc-500">EMI</div>
                <div class="text-sm font-semibold text-white mt-0.5">{{ currency(loan.emiAmount) }}</div>
              </div>
              <div>
                <div class="text-[11px] uppercase tracking-wider text-zinc-500">Tenure Left</div>
                <div class="text-sm font-semibold text-white mt-0.5">
                  {{ loan.status === 'ACTIVE'
                    ? `${Math.max((loan.tenureMonths || 0) - Math.max(loan.disbursedDate ? monthsBetween(loan.disbursedDate, new Date()) : 0, 0), 0)} / ${loan.tenureMonths || 0} mo`
                    : `${loan.tenureMonths || 0} mo` }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <Modal
      :open="!!forecloseTarget"
      @close="closeForeclose"
      :title="forecloseResult ? 'Loan Foreclosed' : 'Foreclose Loan'"
    >
      <div v-if="forecloseTarget && !forecloseResult" class="space-y-4">
        <p class="text-sm text-zinc-400">
          You're about to foreclose your <span class="text-white font-medium">{{ forecloseTarget.loanType }}</span>
          loan. A 2% foreclosure charge applies on the outstanding balance.
        </p>

        <div class="rounded-xl bg-base-900 border border-white/10 p-4 space-y-2">
          <div class="flex items-center justify-between text-sm">
            <span class="text-zinc-500">Outstanding Balance</span>
            <span class="text-zinc-200 font-medium">{{ currency(forecloseTarget.outstandingBalance) }}</span>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-zinc-500">Foreclosure Charge (2%)</span>
            <span class="text-zinc-200 font-medium">{{ currency(forecloseCharge) }}</span>
          </div>
          <div class="flex items-center justify-between text-sm pt-2 border-t border-white/5">
            <span class="text-zinc-400 font-medium">Total Payable</span>
            <span class="text-white font-semibold">{{ currency(forecloseTotalPayable) }}</span>
          </div>
        </div>

        <div>
          <label class="label-text">Pay From</label>
          <select class="input-field" v-model="forecloseAccountId">
            <option value="" disabled>
              Select account
            </option>
            <option v-for="acc in accounts" :key="acc.id" :value="acc.id">
              {{ acc.accountType }} · {{ acc.accountNumber }} ({{ currency(acc.balance) }})
            </option>
          </select>
        </div>

        <div v-if="forecloseError" class="flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
          <AlertCircle :size="16" />
          {{ forecloseError }}
        </div>

        <div class="flex gap-3 pt-2">
          <button type="button" @click="closeForeclose" class="btn-secondary flex-1">
            Cancel
          </button>
          <button type="button" @click="handleForeclose" :disabled="forecloseLoading" class="btn-primary flex-1">
            {{ forecloseLoading ? 'Processing…' : 'Confirm Foreclosure' }}
          </button>
        </div>
      </div>

      <div v-if="forecloseResult" class="space-y-4">
        <div class="flex items-center gap-2 text-sm text-accent-emerald bg-accent-emerald/10 border border-accent-emerald/20 rounded-xl px-4 py-3">
          <CheckCircle2 :size="16" />
          Loan foreclosed successfully.
        </div>
        <div class="rounded-xl bg-base-900 border border-white/10 p-4 space-y-2">
          <div class="flex items-center justify-between text-sm">
            <span class="text-zinc-500">Status</span>
            <span class="text-zinc-200 font-medium">{{ forecloseResult.status }}</span>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-zinc-500">Remaining Outstanding</span>
            <span class="text-zinc-200 font-medium">{{ currency(forecloseResult.outstandingBalance) }}</span>
          </div>
          <div class="flex items-center justify-between text-sm pt-2 border-t border-white/5">
            <span class="text-zinc-400 font-medium">Amount Paid</span>
            <span class="text-white font-semibold">{{ currency(forecloseTotalPayable) }}</span>
          </div>
        </div>
        <button type="button" @click="closeForeclose" class="btn-primary w-full">
          Done
        </button>
      </div>
    </Modal>
  </div>
</template>
