import { useRef, useState } from 'react';
import {
  UserCircle, Mail, Phone, MapPin, Camera, CreditCard as CardIcon,
  Fingerprint, Calendar, ShieldCheck, Lock, Eye, EyeOff, AlertCircle,
  CheckCircle2, BadgeCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { profileService } from '../../services/profileService';
import Spinner from '../../components/common/Spinner';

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

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    addressLine1: user?.addressLine1 || '',
    addressLine2: user?.addressLine2 || '',
    city: user?.city || '',
    state: user?.state || '',
    pincode: user?.pincode || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoError, setPhotoError] = useState('');

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPw, setShowPw] = useState({ current: false, next: false, confirm: false });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');
    setSavingProfile(true);
    try {
      const updated = await profileService.update(form);
      setUser(updated);
      persistUser(updated);
      setProfileSuccess('Profile updated successfully');
    } catch (err) {
      setProfileError(err.response?.data?.message || 'Unable to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    setPhotoPreview(URL.createObjectURL(file));
    setUploadingPhoto(true);
    try {
      const updated = await profileService.uploadPhoto(file);
      setUser(updated);
      persistUser(updated);
    } catch (err) {
      setPhotoError(err.response?.data?.message || 'Unable to upload photo');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');

    if (pwForm.newPassword.length < 8) {
      setPwError('New password must be at least 8 characters');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError('New password and confirmation do not match');
      return;
    }

    setPwSaving(true);
    try {
      await profileService.changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwSuccess('Password changed successfully');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwError(err.response?.data?.message || 'Unable to change password');
    } finally {
      setPwSaving(false);
    }
  };

  const displayPhoto = photoPreview || user?.photoUrl;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">My Profile</h1>
        <p className="text-sm text-zinc-500 mt-1">Manage your personal information and account security</p>
      </div>

      {/* Identity card */}
      <div className="glass-card p-6 animate-slide-up">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className="relative shrink-0">
            <div className="h-24 w-24 rounded-2xl bg-gradient-to-br from-accent-emerald to-accent-cyan flex items-center justify-center overflow-hidden">
              {displayPhoto ? (
                <img src={displayPhoto} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <UserCircle size={48} className="text-base-950" />
              )}
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingPhoto}
              className="absolute -bottom-2 -right-2 h-9 w-9 rounded-xl bg-base-900 border border-white/10 flex items-center justify-center text-zinc-300 hover:text-accent-emerald hover:border-accent-emerald/40 transition-colors"
              title="Change photo"
            >
              {uploadingPhoto ? <Spinner size={16} /> : <Camera size={16} />}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoChange}
            />
          </div>

          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <h2 className="text-xl font-bold text-white">{user?.fullName || '—'}</h2>
              {user?.status === 'ACTIVE' && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-accent-emerald bg-accent-emerald/10 border border-accent-emerald/20 rounded-full px-2.5 py-0.5 w-fit mx-auto sm:mx-0">
                  <BadgeCheck size={12} /> {user.status}
                </span>
              )}
            </div>
            <p className="text-sm text-zinc-500 mt-1">Customer ID: {user?.customerId || '—'}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-sm">
              <div className="flex items-center gap-2 text-zinc-400">
                <Mail size={14} className="text-zinc-500" /> {user?.email || '—'}
              </div>
              <div className="flex items-center gap-2 text-zinc-400">
                <Phone size={14} className="text-zinc-500" /> {user?.phone || '—'}
              </div>
              <div className="flex items-center gap-2 text-zinc-400">
                <CardIcon size={14} className="text-zinc-500" /> PAN: {maskTail(user?.panNumber)}
              </div>
              <div className="flex items-center gap-2 text-zinc-400">
                <Fingerprint size={14} className="text-zinc-500" /> Aadhaar: {maskTail(user?.aadhaarNumber)}
              </div>
              <div className="flex items-center gap-2 text-zinc-400">
                <Calendar size={14} className="text-zinc-500" /> DOB: {user?.dateOfBirth || '—'}
              </div>
              <div className="flex items-center gap-2 text-zinc-400">
                <ShieldCheck size={14} className="text-zinc-500" /> Credit score: {user?.creditScore ?? '—'}
              </div>
            </div>
            {photoError && (
              <div className="mt-3 flex items-center gap-2 text-xs text-accent-rose">
                <AlertCircle size={14} /> {photoError}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Editable profile form */}
      <div className="glass-card p-6 animate-slide-up">
        <h3 className="text-lg font-semibold text-white mb-1 flex items-center gap-2">
          <MapPin size={18} className="text-accent-emerald" /> Personal Details
        </h3>
        <p className="text-sm text-zinc-500 mb-5">Update your name and address information</p>

        {profileError && (
          <div className="mb-4 flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
            <AlertCircle size={16} /> {profileError}
          </div>
        )}
        {profileSuccess && (
          <div className="mb-4 flex items-center gap-2 text-sm text-accent-emerald bg-accent-emerald/10 border border-accent-emerald/20 rounded-xl px-4 py-3">
            <CheckCircle2 size={16} /> {profileSuccess}
          </div>
        )}

        <form onSubmit={handleProfileSubmit} className="space-y-4">
          <div>
            <label className="label-text">Full Name</label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={120}
              className="input-field"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Address Line 1</label>
              <input
                type="text"
                className="input-field"
                value={form.addressLine1}
                onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Address Line 2</label>
              <input
                type="text"
                className="input-field"
                value={form.addressLine2}
                onChange={(e) => setForm({ ...form, addressLine2: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text">City</label>
              <input
                type="text"
                className="input-field"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">State</label>
              <input
                type="text"
                className="input-field"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Pincode</label>
              <input
                type="text"
                className="input-field"
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
              />
            </div>
          </div>

          <button type="submit" disabled={savingProfile} className="btn-primary">
            {savingProfile ? <Spinner size={16} /> : 'Save Changes'}
          </button>
        </form>
      </div>

      {/* Security */}
      <div className="glass-card p-6 animate-slide-up">
        <h3 className="text-lg font-semibold text-white mb-1 flex items-center gap-2">
          <Lock size={18} className="text-accent-purple" /> Security
        </h3>
        <p className="text-sm text-zinc-500 mb-5">Change your account password</p>

        {pwError && (
          <div className="mb-4 flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
            <AlertCircle size={16} /> {pwError}
          </div>
        )}
        {pwSuccess && (
          <div className="mb-4 flex items-center gap-2 text-sm text-accent-emerald bg-accent-emerald/10 border border-accent-emerald/20 rounded-xl px-4 py-3">
            <CheckCircle2 size={16} /> {pwSuccess}
          </div>
        )}

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div>
            <label className="label-text">Current Password</label>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type={showPw.current ? 'text' : 'password'}
                required
                className="input-field pl-10 pr-10"
                placeholder="••••••••"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              />
              <button
                type="button"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                onClick={() => setShowPw((s) => ({ ...s, current: !s.current }))}
              >
                {showPw.current ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">New Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type={showPw.next ? 'text' : 'password'}
                  required
                  minLength={8}
                  className="input-field pl-10 pr-10"
                  placeholder="••••••••"
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                />
                <button
                  type="button"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                  onClick={() => setShowPw((s) => ({ ...s, next: !s.next }))}
                >
                  {showPw.next ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div>
              <label className="label-text">Confirm New Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type={showPw.confirm ? 'text' : 'password'}
                  required
                  minLength={8}
                  className="input-field pl-10 pr-10"
                  placeholder="••••••••"
                  value={pwForm.confirmPassword}
                  onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                />
                <button
                  type="button"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                  onClick={() => setShowPw((s) => ({ ...s, confirm: !s.confirm }))}
                >
                  {showPw.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </div>

          <p className="text-xs text-zinc-500">Password must be at least 8 characters long.</p>

          <button type="submit" disabled={pwSaving} className="btn-primary">
            {pwSaving ? <Spinner size={16} /> : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
