import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight, AlertCircle, CheckCircle2, User, Hash, Building2, Wallet,
  MessageSquare, Users, Printer,
} from 'lucide-react';
import { transferService } from '../../services/transferService';
import { beneficiaryService } from '../../services/beneficiaryService';
import { accountService } from '../../services/accountService';
import Modal from '../../components/common/Modal';
import Spinner from '../../components/common/Spinner';
import { formatCurrency, formatDateTime, maskAccountNumber } from '../../utils/format';

const PROTOCOLS = [
  { value: 'IMPS', label: 'IMPS', sub: 'Instant, 24x7' },
  { value: 'NEFT', label: 'NEFT', sub: 'Batches, few hours' },
  { value: 'RTGS', label: 'RTGS', sub: 'Real-time, high value' },
  { value: 'UPI', label: 'UPI', sub: 'Instant, app-to-app' },
];

const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const ACCOUNT_PATTERN = /^[0-9]{9,18}$/;

const emptyForm = {
  fromAccountId: '',
  beneficiaryId: '',
  payeeName: '',
  accountNumber: '',
  ifsc: '',
  amount: '',
  remarks: '',
  protocol: 'IMPS',
};

export default function TransferPage() {
  const [accounts, setAccounts] = useState([]);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [loadingMeta, setLoadingMeta] = useState(true);

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    Promise.all([accountService.list().catch(() => []), beneficiaryService.list().catch(() => [])])
      .then(([accs, bens]) => {
        setAccounts(accs || []);
        setBeneficiaries(bens || []);
        setForm((f) => (f.fromAccountId ? f : { ...f, fromAccountId: accs?.[0]?.id ?? '' }));
      })
      .finally(() => setLoadingMeta(false));
  }, []);

  const selectedAccount = useMemo(
    () => accounts.find((a) => String(a.id) === String(form.fromAccountId)),
    [accounts, form.fromAccountId]
  );

  const applyBeneficiary = (id) => {
    if (!id) {
      setForm((f) => ({ ...f, beneficiaryId: '', payeeName: '', accountNumber: '', ifsc: '' }));
      return;
    }
    const b = beneficiaries.find((x) => String(x.id) === String(id));
    if (!b) return;
    setForm((f) => ({
      ...f,
      beneficiaryId: id,
      payeeName: b.beneficiaryName,
      accountNumber: b.accountNumber,
      ifsc: b.ifsc,
    }));
  };

  const validate = () => {
    const errs = {};
    if (!form.fromAccountId) errs.fromAccountId = 'Select a source account';
    if (!form.payeeName?.trim()) errs.payeeName = 'Payee name is required';
    if (!ACCOUNT_PATTERN.test(form.accountNumber || '')) errs.accountNumber = 'Enter a valid 9-18 digit account number';
    if (!IFSC_PATTERN.test((form.ifsc || '').toUpperCase())) errs.ifsc = 'Enter a valid IFSC (e.g. HDFC0001234)';
    const amt = Number(form.amount);
    if (!form.amount || Number.isNaN(amt) || amt <= 0) errs.amount = 'Enter a valid amount greater than 0';
    else if (selectedAccount && amt > Number(selectedAccount.balance)) errs.amount = 'Amount exceeds available balance';
    if (!form.protocol) errs.protocol = 'Select a transfer protocol';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    if (!validate()) return;
    setSubmitting(true);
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
      setResult(res);
      setForm((f) => ({ ...emptyForm, fromAccountId: f.fromAccountId }));
      accountService.list().then(setAccounts).catch(() => {});
    } catch (err) {
      setApiError(err.response?.data?.message || 'Transfer failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const closeResult = () => setResult(null);

  if (loadingMeta) {
    return (
      <div className="glass-card p-16 flex items-center justify-center">
        <Spinner size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <ArrowLeftRight size={22} className="text-accent-emerald" />
          Fund Transfer
        </h1>
        <p className="text-sm text-zinc-500 mt-1">Send money instantly via IMPS, NEFT, RTGS or UPI.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <form onSubmit={handleSubmit} className="lg:col-span-3 glass-card p-6 space-y-5 animate-slide-up">
          {apiError && (
            <div className="flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
              <AlertCircle size={16} />
              {apiError}
            </div>
          )}

          <div>
            <label className="label-text">From Account</label>
            <div className="relative">
              <Wallet size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <select
                className="input-field pl-10"
                value={form.fromAccountId}
                onChange={(e) => setForm({ ...form, fromAccountId: e.target.value })}
              >
                <option value="" disabled>Select account</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.accountType} · {maskAccountNumber(acc.accountNumber)} ({formatCurrency(acc.balance)})
                  </option>
                ))}
              </select>
            </div>
            {errors.fromAccountId && <p className="text-xs text-accent-rose mt-1">{errors.fromAccountId}</p>}
          </div>

          {beneficiaries.length > 0 && (
            <div>
              <label className="label-text">Saved Beneficiary (optional)</label>
              <div className="relative">
                <Users size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                <select
                  className="input-field pl-10"
                  value={form.beneficiaryId}
                  onChange={(e) => applyBeneficiary(e.target.value)}
                >
                  <option value="">Enter manually…</option>
                  {beneficiaries.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nickname} · {b.beneficiaryName} ({maskAccountNumber(b.accountNumber)})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div>
            <label className="label-text">Payee Name</label>
            <div className="relative">
              <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                className="input-field pl-10"
                placeholder="Full name of recipient"
                value={form.payeeName}
                onChange={(e) => setForm({ ...form, payeeName: e.target.value, beneficiaryId: '' })}
              />
            </div>
            {errors.payeeName && <p className="text-xs text-accent-rose mt-1">{errors.payeeName}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Account Number</label>
              <div className="relative">
                <Hash size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  className="input-field pl-10"
                  placeholder="1234567890"
                  value={form.accountNumber}
                  onChange={(e) => setForm({ ...form, accountNumber: e.target.value.replace(/\s/g, ''), beneficiaryId: '' })}
                />
              </div>
              {errors.accountNumber && <p className="text-xs text-accent-rose mt-1">{errors.accountNumber}</p>}
            </div>

            <div>
              <label className="label-text">IFSC Code</label>
              <div className="relative">
                <Building2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  className="input-field pl-10 uppercase"
                  placeholder="HDFC0001234"
                  value={form.ifsc}
                  onChange={(e) => setForm({ ...form, ifsc: e.target.value.toUpperCase(), beneficiaryId: '' })}
                />
              </div>
              {errors.ifsc && <p className="text-xs text-accent-rose mt-1">{errors.ifsc}</p>}
            </div>
          </div>

          <div>
            <label className="label-text">Amount</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 text-sm">₹</span>
              <input
                type="number"
                min="1"
                step="0.01"
                className="input-field pl-8"
                placeholder="0.00"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
            {errors.amount && <p className="text-xs text-accent-rose mt-1">{errors.amount}</p>}
            {selectedAccount && (
              <p className="text-xs text-zinc-500 mt-1">Available balance: {formatCurrency(selectedAccount.balance)}</p>
            )}
          </div>

          <div>
            <label className="label-text">Transfer Protocol</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PROTOCOLS.map(({ value, label, sub }) => (
                <button
                  type="button"
                  key={value}
                  onClick={() => setForm({ ...form, protocol: value })}
                  className={`flex flex-col items-center gap-0.5 rounded-xl border px-2 py-3 text-xs font-medium transition-all ${
                    form.protocol === value
                      ? 'border-accent-emerald/60 bg-accent-emerald/10 text-accent-emerald'
                      : 'border-white/10 bg-base-900 text-zinc-400 hover:text-zinc-200 hover:bg-white/5'
                  }`}
                >
                  <span>{label}</span>
                  <span className="text-[10px] text-zinc-500">{sub}</span>
                </button>
              ))}
            </div>
            {errors.protocol && <p className="text-xs text-accent-rose mt-1">{errors.protocol}</p>}
          </div>

          <div>
            <label className="label-text">Remarks (optional)</label>
            <div className="relative">
              <MessageSquare size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                className="input-field pl-10"
                placeholder="e.g. Rent for July"
                value={form.remarks}
                onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? 'Processing…' : 'Send Money'}
          </button>
        </form>

        {/* Summary panel */}
        <div className="lg:col-span-2 glass-card p-6 space-y-4 animate-slide-up h-fit">
          <h2 className="text-lg font-semibold text-white">Transfer Summary</h2>
          <div className="rounded-xl bg-base-900 border border-white/10 p-4 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">Payee</span>
              <span className="text-zinc-200 font-medium">{form.payeeName || '—'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">Account</span>
              <span className="text-zinc-200 font-medium">{form.accountNumber ? maskAccountNumber(form.accountNumber) : '—'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">IFSC</span>
              <span className="text-zinc-200 font-medium">{form.ifsc || '—'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">Protocol</span>
              <span className="text-zinc-200 font-medium">{form.protocol}</span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-white/5">
              <span className="text-zinc-400 font-medium">Amount</span>
              <span className="text-white font-semibold text-base">
                {form.amount ? formatCurrency(form.amount) : '—'}
              </span>
            </div>
          </div>
          <p className="text-xs text-zinc-600">
            Double-check the account number and IFSC before confirming — transfers cannot be reversed.
          </p>
        </div>
      </div>

      <Modal open={!!result} onClose={closeResult} title="Transfer Successful" size="md">
        {result && (
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-2 py-2">
              <div className="h-14 w-14 rounded-full bg-accent-emerald/10 flex items-center justify-center animate-scale-in">
                <CheckCircle2 size={28} className="text-accent-emerald" />
              </div>
              <div className="text-xl font-bold text-white">{formatCurrency(result.amount)}</div>
              <div className="text-xs text-zinc-500">sent to {result.payeeName}</div>
            </div>

            <div id="transfer-receipt" className="rounded-xl bg-base-900 border border-white/10 p-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Transaction Ref</span>
                <span className="text-zinc-200 font-mono">{result.txnRef}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Status</span>
                <span className="text-accent-emerald font-medium">{result.status}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Protocol</span>
                <span className="text-zinc-200 font-medium">{result.protocol}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Date &amp; Time</span>
                <span className="text-zinc-200 font-medium">{formatDateTime(result.timestamp)}</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-white/5">
                <span className="text-zinc-400 font-medium">Balance After</span>
                <span className="text-white font-semibold">{formatCurrency(result.balanceAfter)}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button type="button" onClick={() => window.print()} className="btn-secondary flex-1">
                <Printer size={16} />
                Print Receipt
              </button>
              <button type="button" onClick={closeResult} className="btn-primary flex-1">
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
