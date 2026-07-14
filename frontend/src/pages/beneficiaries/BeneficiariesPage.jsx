import { useEffect, useMemo, useState } from 'react';
import {
  Users, Plus, Search, Star, Pencil, Trash2, AlertCircle, CheckCircle2, Building2,
} from 'lucide-react';
import { beneficiaryService } from '../../services/beneficiaryService';
import Modal from '../../components/common/Modal';
import Spinner from '../../components/common/Spinner';
import { maskAccountNumber } from '../../utils/format';

const emptyForm = { nickname: '', beneficiaryName: '', accountNumber: '', ifsc: '', bankName: '' };
const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const ACCOUNT_PATTERN = /^[0-9]{9,18}$/;

export default function BeneficiariesPage() {
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [toggling, setToggling] = useState(null);
  const [notice, setNotice] = useState('');

  const load = () => {
    setLoading(true);
    setLoadError('');
    beneficiaryService
      .list()
      .then((data) => setBeneficiaries(data || []))
      .catch((err) => setLoadError(err.response?.data?.message || 'Failed to load beneficiaries'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 2500);
    return () => clearTimeout(t);
  }, [notice]);

  const filtered = useMemo(() => {
    const list = [...beneficiaries].sort((a, b) => (b.favorite === a.favorite ? 0 : b.favorite ? 1 : -1));
    if (!search.trim()) return list;
    const q = search.trim().toLowerCase();
    return list.filter(
      (b) =>
        b.nickname?.toLowerCase().includes(q) ||
        b.beneficiaryName?.toLowerCase().includes(q) ||
        b.accountNumber?.includes(q) ||
        b.ifsc?.toLowerCase().includes(q)
    );
  }, [beneficiaries, search]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormErrors({});
    setSaveError('');
    setModalOpen(true);
  };

  const openEdit = (b) => {
    setEditing(b);
    setForm({
      nickname: b.nickname || '',
      beneficiaryName: b.beneficiaryName || '',
      accountNumber: b.accountNumber || '',
      ifsc: b.ifsc || '',
      bankName: b.bankName || '',
    });
    setFormErrors({});
    setSaveError('');
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
  };

  const validate = () => {
    const errs = {};
    if (!form.nickname.trim()) errs.nickname = 'Nickname is required';
    if (!form.beneficiaryName.trim()) errs.beneficiaryName = 'Beneficiary name is required';
    if (!ACCOUNT_PATTERN.test(form.accountNumber)) errs.accountNumber = 'Enter a valid 9-18 digit account number';
    if (!IFSC_PATTERN.test(form.ifsc.toUpperCase())) errs.ifsc = 'Enter a valid IFSC code';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaveError('');
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        nickname: form.nickname.trim(),
        beneficiaryName: form.beneficiaryName.trim(),
        accountNumber: form.accountNumber.trim(),
        ifsc: form.ifsc.trim().toUpperCase(),
        bankName: form.bankName.trim(),
      };
      if (editing) {
        await beneficiaryService.update(editing.id, payload);
        setNotice('Beneficiary updated');
      } else {
        await beneficiaryService.add(payload);
        setNotice('Beneficiary added');
      }
      closeModal();
      load();
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Failed to save beneficiary');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await beneficiaryService.remove(deleteTarget.id);
      setDeleteTarget(null);
      setNotice('Beneficiary removed');
      load();
    } catch (err) {
      setDeleteError(err.response?.data?.message || 'Failed to remove beneficiary');
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleFavorite = async (b) => {
    setToggling(b.id);
    try {
      const updated = await beneficiaryService.toggleFavorite(b.id);
      setBeneficiaries((list) => list.map((x) => (x.id === b.id ? updated : x)));
    } catch {
      // no-op; keep prior state
    } finally {
      setToggling(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Users size={22} className="text-accent-emerald" />
            Beneficiaries
          </h1>
          <p className="text-sm text-zinc-500 mt-1">Manage saved payees for faster transfers.</p>
        </div>
        <button onClick={openAdd} className="btn-primary">
          <Plus size={16} />
          Add Beneficiary
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm text-accent-emerald bg-accent-emerald/10 border border-accent-emerald/20 rounded-xl px-4 py-3">
          <CheckCircle2 size={16} />
          {notice}
        </div>
      )}

      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
        <input
          className="input-field pl-10"
          placeholder="Search by name, nickname, account or IFSC…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="glass-card p-16 flex items-center justify-center">
          <Spinner size={32} />
        </div>
      ) : loadError ? (
        <div className="glass-card p-6 flex items-center gap-2 text-sm text-accent-rose">
          <AlertCircle size={16} />
          {loadError}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card p-16 text-center text-sm text-zinc-500">
          {beneficiaries.length === 0 ? 'No beneficiaries yet. Add one to get started.' : 'No beneficiaries match your search.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((b) => (
            <div key={b.id} className="glass-card p-5 space-y-3 animate-slide-up">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-accent-purple/10 text-accent-purple flex items-center justify-center font-semibold">
                    {b.beneficiaryName?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                  <div>
                    <div className="text-white font-semibold">{b.nickname}</div>
                    <div className="text-xs text-zinc-500">{b.beneficiaryName}</div>
                  </div>
                </div>
                <button
                  onClick={() => handleToggleFavorite(b)}
                  disabled={toggling === b.id}
                  className="text-zinc-500 hover:text-accent-amber transition-colors disabled:opacity-50"
                  title={b.favorite ? 'Remove from favorites' : 'Mark as favorite'}
                >
                  <Star size={18} className={b.favorite ? 'fill-accent-amber text-accent-amber' : ''} />
                </button>
              </div>

              <div className="space-y-1.5 text-xs text-zinc-500">
                <div className="flex items-center justify-between">
                  <span>Account</span>
                  <span className="text-zinc-300 font-mono">{maskAccountNumber(b.accountNumber)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>IFSC</span>
                  <span className="text-zinc-300 font-mono">{b.ifsc}</span>
                </div>
                {b.bankName && (
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1"><Building2 size={12} /> Bank</span>
                    <span className="text-zinc-300">{b.bankName}</span>
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-2 border-t border-white/5">
                <button
                  onClick={() => openEdit(b)}
                  className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium text-zinc-300 hover:bg-white/5 border border-white/10 rounded-lg px-3 py-2 transition-colors"
                >
                  <Pencil size={13} />
                  Edit
                </button>
                <button
                  onClick={() => {
                    setDeleteTarget(b);
                    setDeleteError('');
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium text-accent-rose hover:bg-accent-rose/10 border border-accent-rose/20 rounded-lg px-3 py-2 transition-colors"
                >
                  <Trash2 size={13} />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={closeModal} title={editing ? 'Edit Beneficiary' : 'Add Beneficiary'}>
        <form onSubmit={handleSave} className="space-y-4">
          {saveError && (
            <div className="flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
              <AlertCircle size={16} />
              {saveError}
            </div>
          )}

          <div>
            <label className="label-text">Nickname</label>
            <input
              className="input-field"
              placeholder="e.g. Mom, Landlord"
              value={form.nickname}
              onChange={(e) => setForm({ ...form, nickname: e.target.value })}
            />
            {formErrors.nickname && <p className="text-xs text-accent-rose mt-1">{formErrors.nickname}</p>}
          </div>

          <div>
            <label className="label-text">Beneficiary Name</label>
            <input
              className="input-field"
              placeholder="Full name as per bank records"
              value={form.beneficiaryName}
              onChange={(e) => setForm({ ...form, beneficiaryName: e.target.value })}
            />
            {formErrors.beneficiaryName && <p className="text-xs text-accent-rose mt-1">{formErrors.beneficiaryName}</p>}
          </div>

          <div>
            <label className="label-text">Account Number</label>
            <input
              className="input-field"
              placeholder="1234567890"
              value={form.accountNumber}
              onChange={(e) => setForm({ ...form, accountNumber: e.target.value.replace(/\s/g, '') })}
            />
            {formErrors.accountNumber && <p className="text-xs text-accent-rose mt-1">{formErrors.accountNumber}</p>}
          </div>

          <div>
            <label className="label-text">IFSC Code</label>
            <input
              className="input-field uppercase"
              placeholder="HDFC0001234"
              value={form.ifsc}
              onChange={(e) => setForm({ ...form, ifsc: e.target.value.toUpperCase() })}
            />
            {formErrors.ifsc && <p className="text-xs text-accent-rose mt-1">{formErrors.ifsc}</p>}
          </div>

          <div>
            <label className="label-text">Bank Name (optional)</label>
            <input
              className="input-field"
              placeholder="e.g. HDFC Bank"
              value={form.bankName}
              onChange={(e) => setForm({ ...form, bankName: e.target.value })}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={closeModal} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Beneficiary'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Remove Beneficiary" size="sm">
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm text-zinc-400">
              Are you sure you want to remove{' '}
              <span className="text-white font-medium">{deleteTarget.nickname}</span> from your beneficiaries? This
              cannot be undone.
            </p>
            {deleteError && (
              <div className="flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
                <AlertCircle size={16} />
                {deleteError}
              </div>
            )}
            <div className="flex gap-3">
              <button type="button" onClick={() => setDeleteTarget(null)} className="btn-secondary flex-1">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-accent-rose text-base-950 font-semibold px-5 py-3 transition-all hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50"
              >
                {deleting ? 'Removing…' : 'Remove'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
