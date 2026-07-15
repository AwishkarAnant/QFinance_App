<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Wallet, Mail, Lock, Eye, EyeOff, AlertCircle } from '@lucide/vue';
import { useAuthStore } from '../../stores/auth';

const authStore = useAuthStore();
const router = useRouter();

const form = reactive({ email: '', password: '', rememberMe: false });
const showPassword = ref(false);
const error = ref('');
const loading = ref(false);

async function handleSubmit() {
  error.value = '';
  loading.value = true;
  try {
    await authStore.login(form.email, form.password, form.rememberMe);
    router.push('/dashboard');
  } catch (err) {
    error.value = err.response?.data?.message || 'Invalid email or password';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="min-h-screen bg-base-950 flex items-center justify-center p-4 relative overflow-hidden">
    <div class="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-accent-emerald/10 blur-3xl" />
    <div class="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-accent-purple/10 blur-3xl" />

    <div class="w-full max-w-md glass-card p-8 relative animate-slide-up">
      <div class="flex items-center gap-3 mb-8">
        <div class="h-11 w-11 rounded-2xl bg-gradient-to-br from-accent-emerald to-accent-cyan flex items-center justify-center">
          <Wallet :size="22" class="text-base-950" />
        </div>
        <div>
          <div class="text-xl font-bold text-white">Hot Food Bank</div>
          <div class="text-xs text-zinc-500">Net Banking Portal</div>
        </div>
      </div>

      <h1 class="text-2xl font-bold text-white mb-1">Welcome back</h1>
      <p class="text-sm text-zinc-500 mb-6">Sign in to access your account</p>

      <div v-if="error" class="mb-4 flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
        <AlertCircle :size="16" />
        {{ error }}
      </div>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div>
          <label class="label-text">Email Address</label>
          <div class="relative">
            <Mail :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="email"
              required
              class="input-field pl-10"
              placeholder="you@example.com"
              v-model="form.email"
            />
          </div>
        </div>

        <div>
          <label class="label-text">Password</label>
          <div class="relative">
            <Lock :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              :type="showPassword ? 'text' : 'password'"
              required
              class="input-field pl-10 pr-10"
              placeholder="••••••••"
              v-model="form.password"
            />
            <button
              type="button"
              class="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
              @click="showPassword = !showPassword"
            >
              <EyeOff v-if="showPassword" :size="16" />
              <Eye v-else :size="16" />
            </button>
          </div>
        </div>

        <div class="flex items-center justify-between text-sm">
          <label class="flex items-center gap-2 text-zinc-400 cursor-pointer">
            <input
              type="checkbox"
              class="rounded border-white/20 bg-base-900 accent-accent-emerald"
              v-model="form.rememberMe"
            />
            Remember me
          </label>
          <router-link to="/forgot-password" class="text-accent-emerald hover:underline">
            Forgot password?
          </router-link>
        </div>

        <button type="submit" :disabled="loading" class="btn-primary w-full">
          {{ loading ? 'Signing in…' : 'Sign In' }}
        </button>
      </form>

      <p class="text-sm text-zinc-500 text-center mt-6">
        Don't have an account?
        <router-link to="/register" class="text-accent-emerald hover:underline">
          Create one
        </router-link>
      </p>

      <div class="mt-6 pt-6 border-t border-white/5 text-xs text-zinc-600 space-y-1">
        <p class="font-medium text-zinc-500">Demo credentials (password: Password@123)</p>
        <p>customer@hotfood.com · admin@hotfood.com · support@hotfood.com</p>
      </div>
    </div>
  </div>
</template>
