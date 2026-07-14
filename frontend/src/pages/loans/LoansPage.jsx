import { useEffect, useMemo, useState } from 'react';
import {
  Landmark, Calculator, Home, Car, User, Wallet, AlertCircle, CheckCircle2, Ban, TrendingDown,
} from 'lucide-react';
import { loanService } from '../../services/loanService';
import { accountService } from '../../services/accountService';
import Modal from '../../components/common/Modal';
import Spinner from '../../components/common/Spinner';
import StatCard from '../../components/common/StatCard';

const LOAN_TYPES = [
  { value: 'PERSONAL', label: 'Personal Loan', icon: User },
  { value: 'HOME', label: 'Home Loan', icon: Home },
  { value: 'CAR', label: 'Car Loan', icon: Car },
];

const currency = (v) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(
    Number(v || 0)
  );

const monthsBetween = (from, to) => {
  const a = new Date(from);
  const b = new Date(to);
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
};

export default function LoansPage() {
  const [loans, setLoans] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loadingLoans, setLoadingLoans] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [form, setForm] = useState({
    loanType: 'PERSONAL',
    principal: '100000',
    tenureMonths: '12',
    toAccountId: '',
  });

  const [emi, setEmi] = useState(null);
  const [emiLoading, setEmiLoading] = useState(false);
  const [emiError, setEmiError] = useState('');

  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState('');
  const [applySuccess, setApplySuccess] = useState('');

  const [forecloseTarget, setForecloseTarget] = useState(null);
  const [forecloseAccountId, setForecloseAccountId] = useState('');
  const [forecloseLoading, setForecloseLoading] = useState(false);
  const [forecloseError, setForecloseError] = useState('');
  const [forecloseResult, setForecloseResult] = useState(null);

  const loadLoans = async () => {
    setLoadingLoans(true);
    setLoadError('');
    try {
      const data = await loanService.list();
      setLoans(data || []);
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Failed to load loans');
    } finally {
      setLoadingLoans(false);
    }
  };

  useEffect(() => {
    loadLoans();
    accountService
      .list()
      .then((data) => {
        setAccounts(data || []);
        setForm((f) => (f.toAccountId ? f : { ...f, toAccountId: data?.[0]?.id ?? '' }));
      })
      .catch(() => {});
  }, []);

  // Debounced live EMI calculation
  useEffect(() => {
    const principal = Number(form.principal);
    const tenureMonths = Number(form.tenureMonths);
    if (!form.loanType || !principal || principal <= 0 || !tenureMonths || tenureMonths <= 0) {
      setEmi(null);
      setEmiError('');
      return;
    }
    setEmiLoading(true);
    setEmiError('');
    const handle = setTimeout(() => {
      loanService
        .calculateEmi({ loanType: form.loanType, principal, tenureMonths })
        .then((data) => setEmi(data))
        .catch((err) => {
          setEmi(null);
          setEmiError(err.response?.data?.message || 'Could not calculate EMI');
        })
        .finally(() => setEmiLoading(false));
    }, 300);
    return () => clearTimeout(handle);
  }, [form.loanType, form.principal, form.tenureMonths]);

  const activeLoans = useMemo(() => loans.filter((l) => l.status === 'ACTIVE'), [loans]);
  const totalOutstanding = useMemo(
    () => activeLoans.reduce((sum, l) => sum + Number(l.outstandingBalance || 0), 0),
    [activeLoans]
  );
  const totalEmi = useMemo(
    () => activeLoans.reduce((sum, l) => sum + Number(l.emiAmount || 0), 0),
    [activeLoans]
  );

  const handleApply = async (e) => {
    e.preventDefault();
    setApplyError('');
    setApplySuccess('');
    if (!form.toAccountId) {
      setApplyError('Please select a disbursement account');
      return;
    }
    setApplying(true);
    try {
      await loanService.apply({
        loanType: form.loanType,
        toAccountId: Number(form.toAccountId),
        principalAmount: Number(form.principal),
        tenureMonths: Number(form.tenureMonths),
      });
      setApplySuccess('Loan approved and disbursed successfully.');
      await loadLoans();
    } catch (err) {
      setApplyError(err.response?.data?.message || 'Loan application failed');
    } finally {
      setApplying(false);
    }
  };

  const openForeclose = (loan) => {
    setForecloseTarget(loan);
    setForecloseAccountId(accounts?.[0]?.id ?? '');
    setForecloseError('');
    setForecloseResult(null);
  };

  const closeForeclose = () => {
    setForecloseTarget(null);
    setForecloseError('');
    setForecloseResult(null);
  };

  const forecloseCharge = forecloseTarget
    ? Number(forecloseTarget.outstandingBalance || 0) * 0.02
    : 0;
  const forecloseTotalPayable = forecloseTarget
    ? Number(forecloseTarget.outstandingBalance || 0) + forecloseCharge
    : 0;

  const handleForeclose = async () => {
    if (!forecloseTarget || !forecloseAccountId) {
      setForecloseError('Please select an account to pay from');
      return;
    }
    setForecloseLoading(true);
    setForecloseError('');
    try {
      const result = await loanService.foreclose(forecloseTarget.id, Number(forecloseAccountId));
      setForecloseResult(result);
      await loadLoans();
    } catch (err) {
      setForecloseError(err.response?.data?.message || 'Foreclosure failed');
    } finally {
      setForecloseLoading(false);
    }
  };

  const statusStyles = {
    ACTIVE: 'text-accent-emerald bg-accent-emerald/10 border-accent-emerald/20',
    FORECLOSED: 'text-accent-cyan bg-accent-cyan/10 border-accent-cyan/20',
    CLOSED: 'text-zinc-400 bg-white/5 border-white/10',
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Landmark size={22} className="text-accent-emerald" />
          Loans
        </h1>
        <p className="text-sm text-zinc-500 mt-1">Apply for a loan, calculate EMIs, and manage repayments.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Active Loans" value={activeLoans.length} icon={Landmark} accent="emerald" />
        <StatCard label="Total Outstanding" value={currency(totalOutstanding)} icon={TrendingDown} accent="amber" />
        <StatCard label="Total Monthly EMI" value={currency(totalEmi)} icon={Wallet} accent="cyan" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Apply / EMI calculator */}
        <div className="lg:col-span-2 glass-card p-6 space-y-5 animate-slide-up">
          <div className="flex items-center gap-2">
            <Calculator size={18} className="text-accent-emerald" />
            <h2 className="text-lg font-semibold text-white">EMI Calculator &amp; Apply</h2>
          </div>

          {applyError && (
            <div className="flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
              <AlertCircle size={16} />
              {applyError}
            </div>
          )}
          {applySuccess && (
            <div className="flex items-center gap-2 text-sm text-accent-emerald bg-accent-emerald/10 border border-accent-emerald/20 rounded-xl px-4 py-3">
              <CheckCircle2 size={16} />
              {applySuccess}
            </div>
          )}

          <form onSubmit={handleApply} className="space-y-4">
            <div>
              <label className="label-text">Loan Type</label>
              <div className="grid grid-cols-3 gap-2">
                {LOAN_TYPES.map(({ value, label, icon: Icon }) => (
                  <button
                    type="button"
                    key={value}
                    onClick={() => setForm((f) => ({ ...f, loanType: value }))}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border px-3 py-3 text-xs font-medium transition-all ${
                      form.loanType === value
                        ? 'border-accent-emerald/60 bg-accent-emerald/10 text-accent-emerald'
                        : 'border-white/10 bg-base-900 text-zinc-400 hover:text-zinc-200 hover:bg-white/5'
                    }`}
                  >
                    <Icon size={16} />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label-text">Principal Amount</label>
              <input
                type="number"
                min="10000"
                step="1000"
                required
                className="input-field"
                placeholder="100000"
                value={form.principal}
                onChange={(e) => setForm({ ...form, principal: e.target.value })}
              />
            </div>

            <div>
              <label className="label-text">Tenure (months)</label>
              <input
                type="number"
                min="1"
                step="1"
                required
                className="input-field"
                placeholder="12"
                value={form.tenureMonths}
                onChange={(e) => setForm({ ...form, tenureMonths: e.target.value })}
              />
            </div>

            <div>
              <label className="label-text">Disbursement Account</label>
              <select
                required
                className="input-field"
                value={form.toAccountId}
                onChange={(e) => setForm({ ...form, toAccountId: e.target.value })}
              >
                <option value="" disabled>
                  Select account
                </option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.accountType} · {acc.accountNumber} ({currency(acc.balance)})
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl bg-base-900 border border-white/10 p-4 space-y-2">
              {emiLoading ? (
                <div className="flex items-center justify-center py-4">
                  <Spinner size={20} />
                </div>
              ) : emiError ? (
                <p className="text-sm text-accent-rose flex items-center gap-2">
                  <AlertCircle size={14} />
                  {emiError}
                </p>
              ) : emi ? (
                <>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-zinc-500">Interest Rate</span>
                    <span className="text-zinc-200 font-medium">{Number(emi.interestRate).toFixed(2)}% p.a.</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-zinc-500">Monthly EMI</span>
                    <span className="text-white font-semibold">{currency(emi.emiAmount)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-zinc-500">Total Interest</span>
                    <span className="text-zinc-200 font-medium">{currency(emi.totalInterest)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-zinc-500">Total Payable</span>
                    <span className="text-zinc-200 font-medium">{currency(emi.totalPayable)}</span>
                  </div>
                </>
              ) : (
                <p className="text-sm text-zinc-500 text-center py-2">
                  Enter principal and tenure to preview your EMI
                </p>
              )}
            </div>

            <button type="submit" disabled={applying || !emi} className="btn-primary w-full">
              {applying ? 'Submitting…' : 'Apply for Loan'}
            </button>
          </form>
        </div>

        {/* Existing loans */}
        <div className="lg:col-span-3 space-y-4">
          <h2 className="text-lg font-semibold text-white">Your Loans</h2>

          {loadingLoans ? (
            <div className="glass-card p-10 flex items-center justify-center">
              <Spinner size={28} />
            </div>
          ) : loadError ? (
            <div className="glass-card p-6 flex items-center gap-2 text-sm text-accent-rose">
              <AlertCircle size={16} />
              {loadError}
            </div>
          ) : loans.length === 0 ? (
            <div className="glass-card p-10 text-center text-zinc-500 text-sm">
              You have no loans yet. Use the calculator to apply for one.
            </div>
          ) : (
            <div className="space-y-3">
              {loans.map((loan) => {
                const totalMonths = loan.tenureMonths || 0;
                const elapsed = loan.disbursedDate ? monthsBetween(loan.disbursedDate, new Date()) : 0;
                const remaining = Math.max(totalMonths - Math.max(elapsed, 0), 0);
                return (
                  <div key={loan.id} className="glass-card p-5 animate-slide-up">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-white font-semibold">{loan.loanType} Loan</span>
                          <span
                            className={`text-[11px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                              statusStyles[loan.status] || statusStyles.CLOSED
                            }`}
                          >
                            {loan.status}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          Principal {currency(loan.principalAmount)} · {Number(loan.interestRate).toFixed(2)}% p.a.
                        </p>
                      </div>
                      {loan.status === 'ACTIVE' && (
                        <button
                          onClick={() => openForeclose(loan)}
                          className="flex items-center gap-1.5 text-xs font-medium text-accent-rose hover:bg-accent-rose/10 border border-accent-rose/20 rounded-lg px-3 py-1.5 transition-colors"
                        >
                          <Ban size={13} />
                          Foreclose
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-zinc-500">Outstanding</div>
                        <div className="text-sm font-semibold text-white mt-0.5">
                          {currency(loan.outstandingBalance)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-zinc-500">EMI</div>
                        <div className="text-sm font-semibold text-white mt-0.5">{currency(loan.emiAmount)}</div>
                      </div>
                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-zinc-500">Tenure Left</div>
                        <div className="text-sm font-semibold text-white mt-0.5">
                          {loan.status === 'ACTIVE' ? `${remaining} / ${totalMonths} mo` : `${totalMonths} mo`}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={!!forecloseTarget}
        onClose={closeForeclose}
        title={forecloseResult ? 'Loan Foreclosed' : 'Foreclose Loan'}
      >
        {forecloseTarget && !forecloseResult && (
          <div className="space-y-4">
            <p className="text-sm text-zinc-400">
              You're about to foreclose your <span className="text-white font-medium">{forecloseTarget.loanType}</span>{' '}
              loan. A 2% foreclosure charge applies on the outstanding balance.
            </p>

            <div className="rounded-xl bg-base-900 border border-white/10 p-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-500">Outstanding Balance</span>
                <span className="text-zinc-200 font-medium">{currency(forecloseTarget.outstandingBalance)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-500">Foreclosure Charge (2%)</span>
                <span className="text-zinc-200 font-medium">{currency(forecloseCharge)}</span>
              </div>
              <div className="flex items-center justify-between text-sm pt-2 border-t border-white/5">
                <span className="text-zinc-400 font-medium">Total Payable</span>
                <span className="text-white font-semibold">{currency(forecloseTotalPayable)}</span>
              </div>
            </div>

            <div>
              <label className="label-text">Pay From</label>
              <select
                className="input-field"
                value={forecloseAccountId}
                onChange={(e) => setForecloseAccountId(e.target.value)}
              >
                <option value="" disabled>
                  Select account
                </option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.accountType} · {acc.accountNumber} ({currency(acc.balance)})
                  </option>
                ))}
              </select>
            </div>

            {forecloseError && (
              <div className="flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
                <AlertCircle size={16} />
                {forecloseError}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={closeForeclose} className="btn-secondary flex-1">
                Cancel
              </button>
              <button type="button" onClick={handleForeclose} disabled={forecloseLoading} className="btn-primary flex-1">
                {forecloseLoading ? 'Processing…' : 'Confirm Foreclosure'}
              </button>
            </div>
          </div>
        )}

        {forecloseResult && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm text-accent-emerald bg-accent-emerald/10 border border-accent-emerald/20 rounded-xl px-4 py-3">
              <CheckCircle2 size={16} />
              Loan foreclosed successfully.
            </div>
            <div className="rounded-xl bg-base-900 border border-white/10 p-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-500">Status</span>
                <span className="text-zinc-200 font-medium">{forecloseResult.status}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-500">Remaining Outstanding</span>
                <span className="text-zinc-200 font-medium">{currency(forecloseResult.outstandingBalance)}</span>
              </div>
              <div className="flex items-center justify-between text-sm pt-2 border-t border-white/5">
                <span className="text-zinc-400 font-medium">Amount Paid</span>
                <span className="text-white font-semibold">{currency(forecloseTotalPayable)}</span>
              </div>
            </div>
            <button type="button" onClick={closeForeclose} className="btn-primary w-full">
              Done
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
