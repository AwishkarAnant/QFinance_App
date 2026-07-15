<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Wallet, AlertCircle } from '@lucide/vue';
import { useAuthStore } from '../../stores/auth';

const authStore = useAuthStore();
const router = useRouter();

const form = reactive({ fullName: '', email: '', phone: '', password: '', panNumber: '' });
const error = ref('');
const loading = ref(false);

async function handleSubmit() {
  error.value = '';
  loading.value = true;
  try {
    await authStore.register(form);
    router.push('/dashboard');
  } catch (err) {
    const fieldErrors = err.response?.data?.fieldErrors;
    const message = fieldErrors ? Object.values(fieldErrors)[0] : err.response?.data?.message;
    error.value = message || 'Registration failed. Please check your details.';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="min-h-screen bg-base-950 flex items-center justify-center p-4 relative overflow-hidden">
    <div class="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-accent-purple/10 blur-3xl" />
    <div class="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-accent-cyan/10 blur-3xl" />

    <div class="w-full max-w-md glass-card p-8 relative animate-slide-up">
      <div class="flex items-center gap-3 mb-8">
        <div class="h-11 w-11 rounded-2xl bg-gradient-to-br from-accent-emerald to-accent-cyan flex items-center justify-center">
          <Wallet :size="22" class="text-base-950" />
        </div>
        <div>
          <div class="text-xl font-bold text-white">Hot Food Bank</div>
          <div class="text-xs text-zinc-500">Open a new account</div>
        </div>
      </div>

      <h1 class="text-2xl font-bold text-white mb-1">Create your account</h1>
      <p class="text-sm text-zinc-500 mb-6">Get a free savings account instantly</p>

      <div v-if="error" class="mb-4 flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
        <AlertCircle :size="16" />
        {{ error }}
      </div>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div>
          <label class="label-text">Full Name</label>
          <input required class="input-field" placeholder="Arjun Mehta" v-model="form.fullName" />
        </div>
        <div>
          <label class="label-text">Email Address</label>
          <input type="email" required class="input-field" placeholder="you@example.com" v-model="form.email" />
        </div>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="label-text">Phone</label>
            <input required maxlength="10" class="input-field" placeholder="9800000000" v-model="form.phone" />
          </div>
          <div>
            <label class="label-text">PAN Number</label>
            <input
              required
              maxlength="10"
              class="input-field uppercase"
              placeholder="ABCDE1234F"
              :value="form.panNumber"
              @input="form.panNumber = $event.target.value.toUpperCase()"
            />
          </div>
        </div>
        <div>
          <label class="label-text">Password</label>
          <input type="password" required minlength="8" class="input-field" placeholder="At least 8 characters" v-model="form.password" />
        </div>

        <button type="submit" :disabled="loading" class="btn-primary w-full">
          {{ loading ? 'Creating account…' : 'Create Account' }}
        </button>
      </form>

      <p class="text-sm text-zinc-500 text-center mt-6">
        Already have an account?
        <router-link to="/login" class="text-accent-emerald hover:underline">
          Sign in
        </router-link>
      </p>
    </div>
  </div>
</template>
