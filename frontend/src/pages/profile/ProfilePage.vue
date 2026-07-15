<script setup>
import { computed, reactive, ref } from 'vue';
import {
  UserCircle, Mail, Phone, MapPin, Camera, CreditCard as CardIcon,
  Fingerprint, Calendar, ShieldCheck, Lock, Eye, EyeOff, AlertCircle,
  CheckCircle2, BadgeCheck,
} from '@lucide/vue';
import { useAuthStore } from '../../stores/auth';
import { profileService } from '../../services/profileService';
import Spinner from '../../components/common/Spinner.vue';

function maskTail(value, visible = 4) {
  if (!value) return '—';
  const str = String(value);
  if (str.length <= visible) return str;
  return 'X'.repeat(str.length - visible) + str.slice(-visible);
}

function persistUser(userData) {
  if (localStorage.getItem('hf_user')) {
    localStorage.setItem('hf_user', JSON.stringify(userData));
  }
  if (sessionStorage.getItem('hf_user')) {
    sessionStorage.setItem('hf_user', JSON.stringify(userData));
  }
}

const authStore = useAuthStore();
const fileInputRef = ref(null);

const form = reactive({
  fullName: authStore.user?.fullName || '',
  addressLine1: authStore.user?.addressLine1 || '',
  addressLine2: authStore.user?.addressLine2 || '',
  city: authStore.user?.city || '',
  state: authStore.user?.state || '',
  pincode: authStore.user?.pincode || '',
});
const savingProfile = ref(false);
const profileError = ref('');
const profileSuccess = ref('');

const uploadingPhoto = ref(false);
const photoPreview = ref(null);
const photoError = ref('');

const pwForm = reactive({ currentPassword: '', newPassword: '', confirmPassword: '' });
const showPw = reactive({ current: false, next: false, confirm: false });
const pwSaving = ref(false);
const pwError = ref('');
const pwSuccess = ref('');

async function handleProfileSubmit() {
  profileError.value = '';
  profileSuccess.value = '';
  savingProfile.value = true;
  try {
    const updated = await profileService.update(form);
    authStore.user = updated;
    persistUser(updated);
    profileSuccess.value = 'Profile updated successfully';
  } catch (err) {
    profileError.value = err.response?.data?.message || 'Unable to update profile';
  } finally {
    savingProfile.value = false;
  }
}

async function handlePhotoChange(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  photoError.value = '';
  photoPreview.value = URL.createObjectURL(file);
  uploadingPhoto.value = true;
  try {
    const updated = await profileService.uploadPhoto(file);
    authStore.user = updated;
    persistUser(updated);
  } catch (err) {
    photoError.value = err.response?.data?.message || 'Unable to upload photo';
  } finally {
    uploadingPhoto.value = false;
    if (fileInputRef.value) fileInputRef.value.value = '';
  }
}

async function handlePasswordSubmit() {
  pwError.value = '';
  pwSuccess.value = '';

  if (pwForm.newPassword.length < 8) {
    pwError.value = 'New password must be at least 8 characters';
    return;
  }
  if (pwForm.newPassword !== pwForm.confirmPassword) {
    pwError.value = 'New password and confirmation do not match';
    return;
  }

  pwSaving.value = true;
  try {
    await profileService.changePassword({
      currentPassword: pwForm.currentPassword,
      newPassword: pwForm.newPassword,
    });
    pwSuccess.value = 'Password changed successfully';
    pwForm.currentPassword = '';
    pwForm.newPassword = '';
    pwForm.confirmPassword = '';
  } catch (err) {
    pwError.value = err.response?.data?.message || 'Unable to change password';
  } finally {
    pwSaving.value = false;
  }
}

const displayPhoto = computed(() => photoPreview.value || authStore.user?.photoUrl);
</script>

<template>
  <div class="max-w-4xl mx-auto space-y-6">
    <div>
      <h1 class="text-2xl font-bold text-white">My Profile</h1>
      <p class="text-sm text-zinc-500 mt-1">Manage your personal information and account security</p>
    </div>

    <!-- Identity card -->
    <div class="glass-card p-6 animate-slide-up">
      <div class="flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <div class="relative shrink-0">
          <div class="h-24 w-24 rounded-2xl bg-gradient-to-br from-accent-emerald to-accent-cyan flex items-center justify-center overflow-hidden">
            <img v-if="displayPhoto" :src="displayPhoto" alt="Profile" class="h-full w-full object-cover" />
            <UserCircle v-else :size="48" class="text-base-950" />
          </div>
          <button
            type="button"
            @click="fileInputRef?.click()"
            :disabled="uploadingPhoto"
            class="absolute -bottom-2 -right-2 h-9 w-9 rounded-xl bg-base-900 border border-white/10 flex items-center justify-center text-zinc-300 hover:text-accent-emerald hover:border-accent-emerald/40 transition-colors"
            title="Change photo"
          >
            <Spinner v-if="uploadingPhoto" :size="16" />
            <Camera v-else :size="16" />
          </button>
          <input
            ref="fileInputRef"
            type="file"
            accept="image/*"
            class="hidden"
            @change="handlePhotoChange"
          />
        </div>

        <div class="flex-1 text-center sm:text-left">
          <div class="flex flex-col sm:flex-row sm:items-center gap-2">
            <h2 class="text-xl font-bold text-white">{{ authStore.user?.fullName || '—' }}</h2>
            <span
              v-if="authStore.user?.status === 'ACTIVE'"
              class="inline-flex items-center gap-1 text-xs font-medium text-accent-emerald bg-accent-emerald/10 border border-accent-emerald/20 rounded-full px-2.5 py-0.5 w-fit mx-auto sm:mx-0"
            >
              <BadgeCheck :size="12" /> {{ authStore.user.status }}
            </span>
          </div>
          <p class="text-sm text-zinc-500 mt-1">Customer ID: {{ authStore.user?.customerId || '—' }}</p>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-sm">
            <div class="flex items-center gap-2 text-zinc-400">
              <Mail :size="14" class="text-zinc-500" /> {{ authStore.user?.email || '—' }}
            </div>
            <div class="flex items-center gap-2 text-zinc-400">
              <Phone :size="14" class="text-zinc-500" /> {{ authStore.user?.phone || '—' }}
            </div>
            <div class="flex items-center gap-2 text-zinc-400">
              <CardIcon :size="14" class="text-zinc-500" /> PAN: {{ maskTail(authStore.user?.panNumber) }}
            </div>
            <div class="flex items-center gap-2 text-zinc-400">
              <Fingerprint :size="14" class="text-zinc-500" /> Aadhaar: {{ maskTail(authStore.user?.aadhaarNumber) }}
            </div>
            <div class="flex items-center gap-2 text-zinc-400">
              <Calendar :size="14" class="text-zinc-500" /> DOB: {{ authStore.user?.dateOfBirth || '—' }}
            </div>
            <div class="flex items-center gap-2 text-zinc-400">
              <ShieldCheck :size="14" class="text-zinc-500" /> Credit score: {{ authStore.user?.creditScore ?? '—' }}
            </div>
          </div>
          <div v-if="photoError" class="mt-3 flex items-center gap-2 text-xs text-accent-rose">
            <AlertCircle :size="14" /> {{ photoError }}
          </div>
        </div>
      </div>
    </div>

    <!-- Editable profile form -->
    <div class="glass-card p-6 animate-slide-up">
      <h3 class="text-lg font-semibold text-white mb-1 flex items-center gap-2">
        <MapPin :size="18" class="text-accent-emerald" /> Personal Details
      </h3>
      <p class="text-sm text-zinc-500 mb-5">Update your name and address information</p>

      <div v-if="profileError" class="mb-4 flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
        <AlertCircle :size="16" /> {{ profileError }}
      </div>
      <div v-if="profileSuccess" class="mb-4 flex items-center gap-2 text-sm text-accent-emerald bg-accent-emerald/10 border border-accent-emerald/20 rounded-xl px-4 py-3">
        <CheckCircle2 :size="16" /> {{ profileSuccess }}
      </div>

      <form @submit.prevent="handleProfileSubmit" class="space-y-4">
        <div>
          <label class="label-text">Full Name</label>
          <input type="text" required minlength="3" maxlength="120" class="input-field" v-model="form.fullName" />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="label-text">Address Line 1</label>
            <input type="text" class="input-field" v-model="form.addressLine1" />
          </div>
          <div>
            <label class="label-text">Address Line 2</label>
            <input type="text" class="input-field" v-model="form.addressLine2" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label class="label-text">City</label>
            <input type="text" class="input-field" v-model="form.city" />
          </div>
          <div>
            <label class="label-text">State</label>
            <input type="text" class="input-field" v-model="form.state" />
          </div>
          <div>
            <label class="label-text">Pincode</label>
            <input type="text" class="input-field" v-model="form.pincode" />
          </div>
        </div>

        <button type="submit" :disabled="savingProfile" class="btn-primary">
          <Spinner v-if="savingProfile" :size="16" />
          <template v-else>Save Changes</template>
        </button>
      </form>
    </div>

    <!-- Security -->
    <div class="glass-card p-6 animate-slide-up">
      <h3 class="text-lg font-semibold text-white mb-1 flex items-center gap-2">
        <Lock :size="18" class="text-accent-purple" /> Security
      </h3>
      <p class="text-sm text-zinc-500 mb-5">Change your account password</p>

      <div v-if="pwError" class="mb-4 flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
        <AlertCircle :size="16" /> {{ pwError }}
      </div>
      <div v-if="pwSuccess" class="mb-4 flex items-center gap-2 text-sm text-accent-emerald bg-accent-emerald/10 border border-accent-emerald/20 rounded-xl px-4 py-3">
        <CheckCircle2 :size="16" /> {{ pwSuccess }}
      </div>

      <form @submit.prevent="handlePasswordSubmit" class="space-y-4">
        <div>
          <label class="label-text">Current Password</label>
          <div class="relative">
            <Lock :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              :type="showPw.current ? 'text' : 'password'"
              required
              class="input-field pl-10 pr-10"
              placeholder="••••••••"
              v-model="pwForm.currentPassword"
            />
            <button
              type="button"
              class="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
              @click="showPw.current = !showPw.current"
            >
              <EyeOff v-if="showPw.current" :size="16" />
              <Eye v-else :size="16" />
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="label-text">New Password</label>
            <div class="relative">
              <Lock :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                :type="showPw.next ? 'text' : 'password'"
                required
                minlength="8"
                class="input-field pl-10 pr-10"
                placeholder="••••••••"
                v-model="pwForm.newPassword"
              />
              <button
                type="button"
                class="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                @click="showPw.next = !showPw.next"
              >
                <EyeOff v-if="showPw.next" :size="16" />
                <Eye v-else :size="16" />
              </button>
            </div>
          </div>
          <div>
            <label class="label-text">Confirm New Password</label>
            <div class="relative">
              <Lock :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                :type="showPw.confirm ? 'text' : 'password'"
                required
                minlength="8"
                class="input-field pl-10 pr-10"
                placeholder="••••••••"
                v-model="pwForm.confirmPassword"
              />
              <button
                type="button"
                class="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                @click="showPw.confirm = !showPw.confirm"
              >
                <EyeOff v-if="showPw.confirm" :size="16" />
                <Eye v-else :size="16" />
              </button>
            </div>
          </div>
        </div>

        <p class="text-xs text-zinc-500">Password must be at least 8 characters long.</p>

        <button type="submit" :disabled="pwSaving" class="btn-primary">
          <Spinner v-if="pwSaving" :size="16" />
          <template v-else>Update Password</template>
        </button>
      </form>
    </div>
  </div>
</template>
