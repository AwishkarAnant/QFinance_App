<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { Wallet, AlertCircle, CheckCircle2 } from '@lucide/vue';
import { authService } from '../../services/authService';

const router = useRouter();
const step = ref(1);
const email = ref('');
const resetToken = ref('');
const mockOtp = ref('');
const otp = ref('');
const newPassword = ref('');
const error = ref('');
const success = ref('');
const loading = ref(false);

async function requestOtp() {
  error.value = '';
  loading.value = true;
  try {
    const data = await authService.forgotPassword({ email: email.value });
    resetToken.value = data.resetToken;
    mockOtp.value = data.mockOtp;
    step.value = 2;
  } catch (err) {
    error.value = err.response?.data?.message || 'Could not find an account with this email';
  } finally {
    loading.value = false;
  }
}

async function resetPassword() {
  error.value = '';
  loading.value = true;
  try {
    await authService.resetPassword({ token: resetToken.value, otp: otp.value, newPassword: newPassword.value });
    success.value = 'Password reset successfully. Redirecting to login…';
    setTimeout(() => router.push('/login'), 1800);
  } catch (err) {
    error.value = err.response?.data?.message || 'Failed to reset password';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="min-h-screen bg-base-950 flex items-center justify-center p-4 relative overflow-hidden">
    <div class="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-accent-cyan/10 blur-3xl" />
    <div class="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-accent-emerald/10 blur-3xl" />

    <div class="w-full max-w-md glass-card p-8 relative animate-slide-up">
      <div class="flex items-center gap-3 mb-8">
        <div class="h-11 w-11 rounded-2xl bg-gradient-to-br from-accent-emerald to-accent-cyan flex items-center justify-center">
          <Wallet :size="22" class="text-base-950" />
        </div>
        <div>
          <div class="text-xl font-bold text-white">Hot Food Bank</div>
          <div class="text-xs text-zinc-500">Account Recovery</div>
        </div>
      </div>

      <div v-if="error" class="mb-4 flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
        <AlertCircle :size="16" />
        {{ error }}
      </div>
      <div v-if="success" class="mb-4 flex items-center gap-2 text-sm text-accent-emerald bg-accent-emerald/10 border border-accent-emerald/20 rounded-xl px-4 py-3">
        <CheckCircle2 :size="16" />
        {{ success }}
      </div>

      <template v-if="step === 1">
        <h1 class="text-2xl font-bold text-white mb-1">Forgot password?</h1>
        <p class="text-sm text-zinc-500 mb-6">Enter your registered email to receive an OTP</p>
        <form @submit.prevent="requestOtp" class="space-y-4">
          <div>
            <label class="label-text">Email Address</label>
            <input type="email" required class="input-field" placeholder="you@example.com" v-model="email" />
          </div>
          <button type="submit" :disabled="loading" class="btn-primary w-full">
            {{ loading ? 'Sending…' : 'Send OTP' }}
          </button>
        </form>
      </template>
      <template v-else>
        <h1 class="text-2xl font-bold text-white mb-1">Verify OTP</h1>
        <p class="text-sm text-zinc-500 mb-2">Enter the OTP and choose a new password</p>
        <p class="text-xs text-accent-amber bg-accent-amber/10 border border-accent-amber/20 rounded-xl px-4 py-2 mb-6">
          Demo mode: mock OTP is <span class="font-mono font-bold">{{ mockOtp }}</span> (would be sent via SMS/email in production)
        </p>
        <form @submit.prevent="resetPassword" class="space-y-4">
          <div>
            <label class="label-text">OTP</label>
            <input required maxlength="6" class="input-field tracking-widest" placeholder="000000" v-model="otp" />
          </div>
          <div>
            <label class="label-text">New Password</label>
            <input type="password" required minlength="8" class="input-field" placeholder="At least 8 characters" v-model="newPassword" />
          </div>
          <button type="submit" :disabled="loading" class="btn-primary w-full">
            {{ loading ? 'Resetting…' : 'Reset Password' }}
          </button>
        </form>
      </template>

      <p class="text-sm text-zinc-500 text-center mt-6">
        Remembered your password?
        <router-link to="/login" class="text-accent-emerald hover:underline">
          Sign in
        </router-link>
      </p>
    </div>
  </div>
</template>
