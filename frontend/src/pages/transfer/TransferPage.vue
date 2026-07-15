<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import {
  ArrowLeftRight, AlertCircle, CheckCircle2, User, Hash, Building2, Wallet,
  MessageSquare, Users, Printer,
} from '@lucide/vue';
import { transferService } from '../../services/transferService';
import { beneficiaryService } from '../../services/beneficiaryService';
import { accountService } from '../../services/accountService';
import Modal from '../../components/common/Modal.vue';
import Spinner from '../../components/common/Spinner.vue';
import { formatCurrency, formatDateTime, maskAccountNumber } from '../../utils/format';

const PROTOCOLS = [
  { value: 'IMPS', label: 'IMPS', sub: 'Instant, 24x7' },
  { value: 'NEFT', label: 'NEFT', sub: 'Batches, few hours' },
  { value: 'RTGS', label: 'RTGS', sub: 'Real-time, high value' },
  { value: 'UPI', label: 'UPI', sub: 'Instant, app-to-app' },
];

const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const ACCOUNT_PATTERN = /^[0-9]{9,18}$/;

function emptyForm() {
  return {
    fromAccountId: '',
    beneficiaryId: '',
    payeeName: '',
    accountNumber: '',
    ifsc: '',
    amount: '',
    remarks: '',
    protocol: 'IMPS',
  };
}

const accounts = ref([]);
const beneficiaries = ref([]);
const loadingMeta = ref(true);

const form = reactive(emptyForm());
const errors = reactive({});
const apiError = ref('');
const submitting = ref(false);
const result = ref(null);

onMounted(() => {
  Promise.all([accountService.list().catch(() => []), beneficiaryService.list().catch(() => [])])
    .then(([accs, bens]) => {
      accounts.value = accs || [];
      beneficiaries.value = bens || [];
      if (!form.fromAccountId) form.fromAccountId = accs?.[0]?.id ?? '';
    })
    .finally(() => { loadingMeta.value = false; });
});

const selectedAccount = computed(() =>
  accounts.value.find((a) => String(a.id) === String(form.fromAccountId))
);

function applyBeneficiary(id) {
  if (!id) {
    form.beneficiaryId = '';
    form.payeeName = '';
    form.accountNumber = '';
    form.ifsc = '';
    return;
  }
  const b = beneficiaries.value.find((x) => String(x.id) === String(id));
  if (!b) return;
  form.beneficiaryId = id;
  form.payeeName = b.beneficiaryName;
  form.accountNumber = b.accountNumber;
  form.ifsc = b.ifsc;
}

function validate() {
  Object.keys(errors).forEach((k) => delete errors[k]);
  if (!form.fromAccountId) errors.fromAccountId = 'Select a source account';
  if (!form.payeeName?.trim()) errors.payeeName = 'Payee name is required';
  if (!ACCOUNT_PATTERN.test(form.accountNumber || '')) errors.accountNumber = 'Enter a valid 9-18 digit account number';
  if (!IFSC_PATTERN.test((form.ifsc || '').toUpperCase())) errors.ifsc = 'Enter a valid IFSC (e.g. HDFC0001234)';
  const amt = Number(form.amount);
  if (!form.amount || Number.isNaN(amt) || amt <= 0) errors.amount = 'Enter a valid amount greater than 0';
  else if (selectedAccount.value && amt > Number(selectedAccount.value.balance)) errors.amount = 'Amount exceeds available balance';
  if (!form.protocol) errors.protocol = 'Select a transfer protocol';
  return Object.keys(errors).length === 0;
}

async function handleSubmit() {
  apiError.value = '';
  if (!validate()) return;
  submitting.value = true;
  try {
    const payload = {
      fromAccountId: Number(form.fromAccountId),
      beneficiaryId: form.beneficiaryId ? Number(form.beneficiaryId) : null,
      payeeName: form.payeeName.trim(),
      accountNumber: form.accountNumber.trim(),
      ifsc: form.ifsc.trim().toUpperCase(),
      amount: Number(form.amount),
      remarks: form.remarks?.trim() || '',
      protocol: form.protocol,
    };
    const res = await transferService.transfer(payload);
    result.value = res;
    const keepFromAccountId = form.fromAccountId;
    Object.assign(form, emptyForm());
    form.fromAccountId = keepFromAccountId;
    accountService.list().then((accs) => { accounts.value = accs; }).catch(() => {});
  } catch (err) {
    apiError.value = err.response?.data?.message || 'Transfer failed. Please try again.';
  } finally {
    submitting.value = false;
  }
}

function closeResult() {
  result.value = null;
}

function printReceipt() {
  window.print();
}
</script>

<template>
  <div v-if="loadingMeta" class="glass-card p-16 flex items-center justify-center">
    <Spinner :size="32" />
  </div>
  <div v-else class="space-y-8">
    <div>
      <h1 class="text-2xl font-bold text-white flex items-center gap-2">
        <ArrowLeftRight :size="22" class="text-accent-emerald" />
        Fund Transfer
      </h1>
      <p class="text-sm text-zinc-500 mt-1">Send money instantly via IMPS, NEFT, RTGS or UPI.</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <form @submit.prevent="handleSubmit" class="lg:col-span-3 glass-card p-6 space-y-5 animate-slide-up">
        <div v-if="apiError" class="flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
          <AlertCircle :size="16" />
          {{ apiError }}
        </div>

        <div>
          <label class="label-text">From Account</label>
          <div class="relative">
            <Wallet :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
            <select class="input-field pl-10" v-model="form.fromAccountId">
              <option value="" disabled>Select account</option>
              <option v-for="acc in accounts" :key="acc.id" :value="acc.id">
                {{ acc.accountType }} · {{ maskAccountNumber(acc.accountNumber) }} ({{ formatCurrency(acc.balance) }})
              </option>
            </select>
          </div>
          <p v-if="errors.fromAccountId" class="text-xs text-accent-rose mt-1">{{ errors.fromAccountId }}</p>
        </div>

        <div v-if="beneficiaries.length > 0">
          <label class="label-text">Saved Beneficiary (optional)</label>
          <div class="relative">
            <Users :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
            <select class="input-field pl-10" :value="form.beneficiaryId" @change="applyBeneficiary($event.target.value)">
              <option value="">Enter manually…</option>
              <option v-for="b in beneficiaries" :key="b.id" :value="b.id">
                {{ b.nickname }} · {{ b.beneficiaryName }} ({{ maskAccountNumber(b.accountNumber) }})
              </option>
            </select>
          </div>
        </div>

        <div>
          <label class="label-text">Payee Name</label>
          <div class="relative">
            <User :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              class="input-field pl-10"
              placeholder="Full name of recipient"
              :value="form.payeeName"
              @input="form.payeeName = $event.target.value; form.beneficiaryId = ''"
            />
          </div>
          <p v-if="errors.payeeName" class="text-xs text-accent-rose mt-1">{{ errors.payeeName }}</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="label-text">Account Number</label>
            <div class="relative">
              <Hash :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                class="input-field pl-10"
                placeholder="1234567890"
                :value="form.accountNumber"
                @input="form.accountNumber = $event.target.value.replace(/\s/g, ''); form.beneficiaryId = ''"
              />
            </div>
            <p v-if="errors.accountNumber" class="text-xs text-accent-rose mt-1">{{ errors.accountNumber }}</p>
          </div>

          <div>
            <label class="label-text">IFSC Code</label>
            <div class="relative">
              <Building2 :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                class="input-field pl-10 uppercase"
                placeholder="HDFC0001234"
                :value="form.ifsc"
                @input="form.ifsc = $event.target.value.toUpperCase(); form.beneficiaryId = ''"
              />
            </div>
            <p v-if="errors.ifsc" class="text-xs text-accent-rose mt-1">{{ errors.ifsc }}</p>
          </div>
        </div>

        <div>
          <label class="label-text">Amount</label>
          <div class="relative">
            <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 text-sm">₹</span>
            <input
              type="number"
              min="1"
              step="0.01"
              class="input-field pl-8"
              placeholder="0.00"
              v-model="form.amount"
            />
          </div>
          <p v-if="errors.amount" class="text-xs text-accent-rose mt-1">{{ errors.amount }}</p>
          <p v-if="selectedAccount" class="text-xs text-zinc-500 mt-1">Available balance: {{ formatCurrency(selectedAccount.balance) }}</p>
        </div>

        <div>
          <label class="label-text">Transfer Protocol</label>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              v-for="p in PROTOCOLS"
              type="button"
              :key="p.value"
              @click="form.protocol = p.value"
              class="flex flex-col items-center gap-0.5 rounded-xl border px-2 py-3 text-xs font-medium transition-all"
              :class="form.protocol === p.value
                ? 'border-accent-emerald/60 bg-accent-emerald/10 text-accent-emerald'
                : 'border-white/10 bg-base-900 text-zinc-400 hover:text-zinc-200 hover:bg-white/5'"
            >
              <span>{{ p.label }}</span>
              <span class="text-[10px] text-zinc-500">{{ p.sub }}</span>
            </button>
          </div>
          <p v-if="errors.protocol" class="text-xs text-accent-rose mt-1">{{ errors.protocol }}</p>
        </div>

        <div>
          <label class="label-text">Remarks (optional)</label>
          <div class="relative">
            <MessageSquare :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input class="input-field pl-10" placeholder="e.g. Rent for July" v-model="form.remarks" />
          </div>
        </div>

        <button type="submit" :disabled="submitting" class="btn-primary w-full">
          {{ submitting ? 'Processing…' : 'Send Money' }}
        </button>
      </form>

      <!-- Summary panel -->
      <div class="lg:col-span-2 glass-card p-6 space-y-4 animate-slide-up h-fit">
        <h2 class="text-lg font-semibold text-white">Transfer Summary</h2>
        <div class="rounded-xl bg-base-900 border border-white/10 p-4 space-y-3 text-sm">
          <div class="flex items-center justify-between">
            <span class="text-zinc-500">Payee</span>
            <span class="text-zinc-200 font-medium">{{ form.payeeName || '—' }}</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-zinc-500">Account</span>
            <span class="text-zinc-200 font-medium">{{ form.accountNumber ? maskAccountNumber(form.accountNumber) : '—' }}</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-zinc-500">IFSC</span>
            <span class="text-zinc-200 font-medium">{{ form.ifsc || '—' }}</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-zinc-500">Protocol</span>
            <span class="text-zinc-200 font-medium">{{ form.protocol }}</span>
          </div>
          <div class="flex items-center justify-between pt-2 border-t border-white/5">
            <span class="text-zinc-400 font-medium">Amount</span>
            <span class="text-white font-semibold text-base">
              {{ form.amount ? formatCurrency(form.amount) : '—' }}
            </span>
          </div>
        </div>
        <p class="text-xs text-zinc-600">
          Double-check the account number and IFSC before confirming — transfers cannot be reversed.
        </p>
      </div>
    </div>

    <Modal :open="!!result" @close="closeResult" title="Transfer Successful" size="md">
      <div v-if="result" class="space-y-4">
        <div class="flex flex-col items-center gap-2 py-2">
          <div class="h-14 w-14 rounded-full bg-accent-emerald/10 flex items-center justify-center animate-scale-in">
            <CheckCircle2 :size="28" class="text-accent-emerald" />
          </div>
          <div class="text-xl font-bold text-white">{{ formatCurrency(result.amount) }}</div>
          <div class="text-xs text-zinc-500">sent to {{ result.payeeName }}</div>
        </div>

        <div id="transfer-receipt" class="rounded-xl bg-base-900 border border-white/10 p-4 space-y-2 text-sm">
          <div class="flex items-center justify-between">
            <span class="text-zinc-500">Transaction Ref</span>
            <span class="text-zinc-200 font-mono">{{ result.txnRef }}</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-zinc-500">Status</span>
            <span class="text-accent-emerald font-medium">{{ result.status }}</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-zinc-500">Protocol</span>
            <span class="text-zinc-200 font-medium">{{ result.protocol }}</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-zinc-500">Date &amp; Time</span>
            <span class="text-zinc-200 font-medium">{{ formatDateTime(result.timestamp) }}</span>
          </div>
          <div class="flex items-center justify-between pt-2 border-t border-white/5">
            <span class="text-zinc-400 font-medium">Balance After</span>
            <span class="text-white font-semibold">{{ formatCurrency(result.balanceAfter) }}</span>
          </div>
        </div>

        <div class="flex gap-3">
          <button type="button" @click="printReceipt" class="btn-secondary flex-1">
            <Printer :size="16" />
            Print Receipt
          </button>
          <button type="button" @click="closeResult" class="btn-primary flex-1">
            Done
          </button>
        </div>
      </div>
    </Modal>
  </div>
</template>
