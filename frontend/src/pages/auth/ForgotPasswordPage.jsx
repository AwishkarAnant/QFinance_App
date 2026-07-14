import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Wallet, AlertCircle, CheckCircle2 } from 'lucide-react';
import { authService } from '../../services/authService';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [mockOtp, setMockOtp] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const requestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await authService.forgotPassword({ email });
      setResetToken(data.resetToken);
      setMockOtp(data.mockOtp);
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not find an account with this email');
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authService.resetPassword({ token: resetToken, otp, newPassword });
      setSuccess('Password reset successfully. Redirecting to login…');
      setTimeout(() => navigate('/login'), 1800);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-accent-cyan/10 blur-3xl" />
      <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-accent-emerald/10 blur-3xl" />

      <div className="w-full max-w-md glass-card p-8 relative animate-slide-up">
        <div className="flex items-center gap-3 mb-8">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-accent-emerald to-accent-cyan flex items-center justify-center">
            <Wallet size={22} className="text-base-950" />
          </div>
          <div>
            <div className="text-xl font-bold text-white">Hot Food Bank</div>
            <div className="text-xs text-zinc-500">Account Recovery</div>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
            <AlertCircle size={16} />
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 flex items-center gap-2 text-sm text-accent-emerald bg-accent-emerald/10 border border-accent-emerald/20 rounded-xl px-4 py-3">
            <CheckCircle2 size={16} />
            {success}
          </div>
        )}

        {step === 1 ? (
          <>
            <h1 className="text-2xl font-bold text-white mb-1">Forgot password?</h1>
            <p className="text-sm text-zinc-500 mb-6">Enter your registered email to receive an OTP</p>
            <form onSubmit={requestOtp} className="space-y-4">
              <div>
                <label className="label-text">Email Address</label>
                <input type="email" required className="input-field" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? 'Sending…' : 'Send OTP'}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-white mb-1">Verify OTP</h1>
            <p className="text-sm text-zinc-500 mb-2">Enter the OTP and choose a new password</p>
            <p className="text-xs text-accent-amber bg-accent-amber/10 border border-accent-amber/20 rounded-xl px-4 py-2 mb-6">
              Demo mode: mock OTP is <span className="font-mono font-bold">{mockOtp}</span> (would be sent via SMS/email in production)
            </p>
            <form onSubmit={resetPassword} className="space-y-4">
              <div>
                <label className="label-text">OTP</label>
                <input required maxLength={6} className="input-field tracking-widest" placeholder="000000" value={otp} onChange={(e) => setOtp(e.target.value)} />
              </div>
              <div>
                <label className="label-text">New Password</label>
                <input type="password" required minLength={8} className="input-field" placeholder="At least 8 characters" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? 'Resetting…' : 'Reset Password'}
              </button>
            </form>
          </>
        )}

        <p className="text-sm text-zinc-500 text-center mt-6">
          Remembered your password?{' '}
          <Link to="/login" className="text-accent-emerald hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
