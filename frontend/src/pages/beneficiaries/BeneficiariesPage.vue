<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import {
  Users, Plus, Search, Star, Pencil, Trash2, AlertCircle, CheckCircle2, Building2,
} from '@lucide/vue';
import { beneficiaryService } from '../../services/beneficiaryService';
import Modal from '../../components/common/Modal.vue';
import Spinner from '../../components/common/Spinner.vue';
import { maskAccountNumber } from '../../utils/format';

function emptyForm() {
  return { nickname: '', beneficiaryName: '', accountNumber: '', ifsc: '', bankName: '' };
}
const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const ACCOUNT_PATTERN = /^[0-9]{9,18}$/;

const beneficiaries = ref([]);
const loading = ref(true);
const loadError = ref('');
const search = ref('');

const modalOpen = ref(false);
const editing = ref(null);
const form = reactive(emptyForm());
const formErrors = reactive({});
const saving = ref(false);
const saveError = ref('');

const deleteTarget = ref(null);
const deleting = ref(false);
const deleteError = ref('');

const toggling = ref(null);
const notice = ref('');

function load() {
  loading.value = true;
  loadError.value = '';
  beneficiaryService
    .list()
    .then((data) => { beneficiaries.value = data || []; })
    .catch((err) => { loadError.value = err.response?.data?.message || 'Failed to load beneficiaries'; })
    .finally(() => { loading.value = false; });
}

onMounted(load);

watch(notice, (val) => {
  if (!val) return;
  const t = setTimeout(() => { notice.value = ''; }, 2500);
  return () => clearTimeout(t);
});

const filtered = computed(() => {
  const list = [...beneficiaries.value].sort((a, b) => (b.favorite === a.favorite ? 0 : b.favorite ? 1 : -1));
  if (!search.value.trim()) return list;
  const q = search.value.trim().toLowerCase();
  return list.filter(
    (b) =>
      b.nickname?.toLowerCase().includes(q) ||
      b.beneficiaryName?.toLowerCase().includes(q) ||
      b.accountNumber?.includes(q) ||
      b.ifsc?.toLowerCase().includes(q)
  );
});

function openAdd() {
  editing.value = null;
  Object.assign(form, emptyForm());
  Object.keys(formErrors).forEach((k) => delete formErrors[k]);
  saveError.value = '';
  modalOpen.value = true;
}

function openEdit(b) {
  editing.value = b;
  Object.assign(form, {
    nickname: b.nickname || '',
    beneficiaryName: b.beneficiaryName || '',
    accountNumber: b.accountNumber || '',
    ifsc: b.ifsc || '',
    bankName: b.bankName || '',
  });
  Object.keys(formErrors).forEach((k) => delete formErrors[k]);
  saveError.value = '';
  modalOpen.value = true;
}

function closeModal() {
  modalOpen.value = false;
  editing.value = null;
}

function validate() {
  Object.keys(formErrors).forEach((k) => delete formErrors[k]);
  if (!form.nickname.trim()) formErrors.nickname = 'Nickname is required';
  if (!form.beneficiaryName.trim()) formErrors.beneficiaryName = 'Beneficiary name is required';
  if (!ACCOUNT_PATTERN.test(form.accountNumber)) formErrors.accountNumber = 'Enter a valid 9-18 digit account number';
  if (!IFSC_PATTERN.test(form.ifsc.toUpperCase())) formErrors.ifsc = 'Enter a valid IFSC code';
  return Object.keys(formErrors).length === 0;
}

async function handleSave() {
  saveError.value = '';
  if (!validate()) return;
  saving.value = true;
  try {
    const payload = {
      nickname: form.nickname.trim(),
      beneficiaryName: form.beneficiaryName.trim(),
      accountNumber: form.accountNumber.trim(),
      ifsc: form.ifsc.trim().toUpperCase(),
      bankName: form.bankName.trim(),
    };
    if (editing.value) {
      await beneficiaryService.update(editing.value.id, payload);
      notice.value = 'Beneficiary updated';
    } else {
      await beneficiaryService.add(payload);
      notice.value = 'Beneficiary added';
    }
    closeModal();
    load();
  } catch (err) {
    saveError.value = err.response?.data?.message || 'Failed to save beneficiary';
  } finally {
    saving.value = false;
  }
}

async function handleDelete() {
  if (!deleteTarget.value) return;
  deleting.value = true;
  deleteError.value = '';
  try {
    await beneficiaryService.remove(deleteTarget.value.id);
    deleteTarget.value = null;
    notice.value = 'Beneficiary removed';
    load();
  } catch (err) {
    deleteError.value = err.response?.data?.message || 'Failed to remove beneficiary';
  } finally {
    deleting.value = false;
  }
}

async function handleToggleFavorite(b) {
  toggling.value = b.id;
  try {
    const updated = await beneficiaryService.toggleFavorite(b.id);
    const idx = beneficiaries.value.findIndex((x) => x.id === b.id);
    if (idx !== -1) beneficiaries.value[idx] = updated;
  } catch {
    // no-op; keep prior state
  } finally {
    toggling.value = null;
  }
}
</script>

<template>
  <div class="space-y-8">
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-white flex items-center gap-2">
          <Users :size="22" class="text-accent-emerald" />
          Beneficiaries
        </h1>
        <p class="text-sm text-zinc-500 mt-1">Manage saved payees for faster transfers.</p>
      </div>
      <button @click="openAdd" class="btn-primary">
        <Plus :size="16" />
        Add Beneficiary
      </button>
    </div>

    <div v-if="notice" class="flex items-center gap-2 text-sm text-accent-emerald bg-accent-emerald/10 border border-accent-emerald/20 rounded-xl px-4 py-3">
      <CheckCircle2 :size="16" />
      {{ notice }}
    </div>

    <div class="relative max-w-md">
      <Search :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
      <input
        class="input-field pl-10"
        placeholder="Search by name, nickname, account or IFSC…"
        v-model="search"
      />
    </div>

    <div v-if="loading" class="glass-card p-16 flex items-center justify-center">
      <Spinner :size="32" />
    </div>
    <div v-else-if="loadError" class="glass-card p-6 flex items-center gap-2 text-sm text-accent-rose">
      <AlertCircle :size="16" />
      {{ loadError }}
    </div>
    <div v-else-if="filtered.length === 0" class="glass-card p-16 text-center text-sm text-zinc-500">
      {{ beneficiaries.length === 0 ? 'No beneficiaries yet. Add one to get started.' : 'No beneficiaries match your search.' }}
    </div>
    <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <div v-for="b in filtered" :key="b.id" class="glass-card p-5 space-y-3 animate-slide-up">
        <div class="flex items-start justify-between">
          <div class="flex items-center gap-3">
            <div class="h-10 w-10 rounded-xl bg-accent-purple/10 text-accent-purple flex items-center justify-center font-semibold">
              {{ b.beneficiaryName?.charAt(0)?.toUpperCase() || '?' }}
            </div>
            <div>
              <div class="text-white font-semibold">{{ b.nickname }}</div>
              <div class="text-xs text-zinc-500">{{ b.beneficiaryName }}</div>
            </div>
          </div>
          <button
            @click="handleToggleFavorite(b)"
            :disabled="toggling === b.id"
            class="text-zinc-500 hover:text-accent-amber transition-colors disabled:opacity-50"
            :title="b.favorite ? 'Remove from favorites' : 'Mark as favorite'"
          >
            <Star :size="18" :class="b.favorite ? 'fill-accent-amber text-accent-amber' : ''" />
          </button>
        </div>

        <div class="space-y-1.5 text-xs text-zinc-500">
          <div class="flex items-center justify-between">
            <span>Account</span>
            <span class="text-zinc-300 font-mono">{{ maskAccountNumber(b.accountNumber) }}</span>
          </div>
          <div class="flex items-center justify-between">
            <span>IFSC</span>
            <span class="text-zinc-300 font-mono">{{ b.ifsc }}</span>
          </div>
          <div v-if="b.bankName" class="flex items-center justify-between">
            <span class="flex items-center gap-1"><Building2 :size="12" /> Bank</span>
            <span class="text-zinc-300">{{ b.bankName }}</span>
          </div>
        </div>

        <div class="flex gap-2 pt-2 border-t border-white/5">
          <button
            @click="openEdit(b)"
            class="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium text-zinc-300 hover:bg-white/5 border border-white/10 rounded-lg px-3 py-2 transition-colors"
          >
            <Pencil :size="13" />
            Edit
          </button>
          <button
            @click="deleteTarget = b; deleteError = ''"
            class="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium text-accent-rose hover:bg-accent-rose/10 border border-accent-rose/20 rounded-lg px-3 py-2 transition-colors"
          >
            <Trash2 :size="13" />
            Delete
          </button>
        </div>
      </div>
    </div>

    <Modal :open="modalOpen" @close="closeModal" :title="editing ? 'Edit Beneficiary' : 'Add Beneficiary'">
      <form @submit.prevent="handleSave" class="space-y-4">
        <div v-if="saveError" class="flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
          <AlertCircle :size="16" />
          {{ saveError }}
        </div>

        <div>
          <label class="label-text">Nickname</label>
          <input class="input-field" placeholder="e.g. Mom, Landlord" v-model="form.nickname" />
          <p v-if="formErrors.nickname" class="text-xs text-accent-rose mt-1">{{ formErrors.nickname }}</p>
        </div>

        <div>
          <label class="label-text">Beneficiary Name</label>
          <input class="input-field" placeholder="Full name as per bank records" v-model="form.beneficiaryName" />
          <p v-if="formErrors.beneficiaryName" class="text-xs text-accent-rose mt-1">{{ formErrors.beneficiaryName }}</p>
        </div>

        <div>
          <label class="label-text">Account Number</label>
          <input
            class="input-field"
            placeholder="1234567890"
            :value="form.accountNumber"
            @input="form.accountNumber = $event.target.value.replace(/\s/g, '')"
          />
          <p v-if="formErrors.accountNumber" class="text-xs text-accent-rose mt-1">{{ formErrors.accountNumber }}</p>
        </div>

        <div>
          <label class="label-text">IFSC Code</label>
          <input
            class="input-field uppercase"
            placeholder="HDFC0001234"
            :value="form.ifsc"
            @input="form.ifsc = $event.target.value.toUpperCase()"
          />
          <p v-if="formErrors.ifsc" class="text-xs text-accent-rose mt-1">{{ formErrors.ifsc }}</p>
        </div>

        <div>
          <label class="label-text">Bank Name (optional)</label>
          <input class="input-field" placeholder="e.g. HDFC Bank" v-model="form.bankName" />
        </div>

        <div class="flex gap-3 pt-2">
          <button type="button" @click="closeModal" class="btn-secondary flex-1">
            Cancel
          </button>
          <button type="submit" :disabled="saving" class="btn-primary flex-1">
            {{ saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Beneficiary' }}
          </button>
        </div>
      </form>
    </Modal>

    <Modal :open="!!deleteTarget" @close="deleteTarget = null" title="Remove Beneficiary" size="sm">
      <div v-if="deleteTarget" class="space-y-4">
        <p class="text-sm text-zinc-400">
          Are you sure you want to remove
          <span class="text-white font-medium">{{ deleteTarget.nickname }}</span> from your beneficiaries? This
          cannot be undone.
        </p>
        <div v-if="deleteError" class="flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
          <AlertCircle :size="16" />
          {{ deleteError }}
        </div>
        <div class="flex gap-3">
          <button type="button" @click="deleteTarget = null" class="btn-secondary flex-1">
            Cancel
          </button>
          <button
            type="button"
            @click="handleDelete"
            :disabled="deleting"
            class="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-accent-rose text-base-950 font-semibold px-5 py-3 transition-all hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50"
          >
            {{ deleting ? 'Removing…' : 'Remove' }}
          </button>
        </div>
      </div>
    </Modal>
  </div>
</template>
