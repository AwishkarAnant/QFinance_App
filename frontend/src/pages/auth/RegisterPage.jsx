import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Wallet, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', panNumber: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      const fieldErrors = err.response?.data?.fieldErrors;
      const message = fieldErrors ? Object.values(fieldErrors)[0] : err.response?.data?.message;
      setError(message || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-accent-purple/10 blur-3xl" />
      <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-accent-cyan/10 blur-3xl" />

      <div className="w-full max-w-md glass-card p-8 relative animate-slide-up">
        <div className="flex items-center gap-3 mb-8">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-accent-emerald to-accent-cyan flex items-center justify-center">
            <Wallet size={22} className="text-base-950" />
          </div>
          <div>
            <div className="text-xl font-bold text-white">Hot Food Bank</div>
            <div className="text-xs text-zinc-500">Open a new account</div>
          </div>
        </div>

        <h1 className="text-2xl font-bold text-white mb-1">Create your account</h1>
        <p className="text-sm text-zinc-500 mb-6">Get a free savings account instantly</p>

        {error && (
          <div className="mb-4 flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text">Full Name</label>
            <input required className="input-field" placeholder="Arjun Mehta" value={form.fullName} onChange={handleChange('fullName')} />
          </div>
          <div>
            <label className="label-text">Email Address</label>
            <input type="email" required className="input-field" placeholder="you@example.com" value={form.email} onChange={handleChange('email')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-text">Phone</label>
              <input required maxLength={10} className="input-field" placeholder="9800000000" value={form.phone} onChange={handleChange('phone')} />
            </div>
            <div>
              <label className="label-text">PAN Number</label>
              <input
                required
                maxLength={10}
                className="input-field uppercase"
                placeholder="ABCDE1234F"
                value={form.panNumber}
                onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })}
              />
            </div>
          </div>
          <div>
            <label className="label-text">Password</label>
            <input type="password" required minLength={8} className="input-field" placeholder="At least 8 characters" value={form.password} onChange={handleChange('password')} />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <p className="text-sm text-zinc-500 text-center mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-accent-emerald hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
