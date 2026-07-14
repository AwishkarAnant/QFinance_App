import { useEffect, useMemo, useState } from 'react';
import {
  PiggyBank, TrendingUp, Percent, Landmark, CheckCircle2, AlertCircle,
  CalendarDays, Wallet, Sparkles,
} from 'lucide-react';
import { investmentService } from '../../services/investmentService';
import { accountService } from '../../services/accountService';
import Spinner from '../../components/common/Spinner';
import StatCard from '../../components/common/StatCard';

const currency = (value) => {
  const n = Number(value);
  if (Number.isNaN(n)) return '—';
  return n.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
};

const TENURE_PRESETS = [3, 6, 12, 24, 36, 60];

export default function WealthPage() {
  const [type, setType] = useState('FD');
  const [principal, setPrincipal] = useState(10000);
  const [tenureMonths, setTenureMonths] = useState(12);
  const [accounts, setAccounts] = useState([]);
  const [fromAccountId, setFromAccountId] = useState('');

  const [calc, setCalc] = useState(null);
  const [calcLoading, setCalcLoading] = useState(false);
  const [calcError, setCalcError] = useState('');

  const [investments, setInvestments] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState('');

  const [booking, setBooking] = useState(false);
  const [bookError, setBookError] = useState('');
  const [bookSuccess, setBookSuccess] = useState('');

  const loadInvestments = () => {
    setListLoading(true);
    setListError('');
    investmentService
      .list()
      .then((data) => setInvestments(Array.isArray(data) ? data : []))
      .catch((err) => setListError(err.response?.data?.message || 'Failed to load investments'))
      .finally(() => setListLoading(false));
  };

  useEffect(() => {
    loadInvestments();
    accountService
      .list()
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setAccounts(list);
        if (list.length > 0) setFromAccountId(String(list[0].id));
      })
      .catch(() => {});
  }, []);

  // Debounced live calculation
  useEffect(() => {
    const principalNum = Number(principal);
    const tenureNum = Number(tenureMonths);
    if (!principalNum || principalNum < 500 || !tenureNum || tenureNum < 1) {
      setCalc(null);
      setCalcError('');
      return undefined;
    }

    setCalcLoading(true);
    setCalcError('');
    const timer = setTimeout(() => {
      investmentService
        .calculate({ type, principal: principalNum, tenureMonths: tenureNum })
        .then((data) => setCalc(data))
        .catch((err) => {
          setCalc(null);
          setCalcError(err.response?.data?.message || 'Unable to calculate returns');
        })
        .finally(() => setCalcLoading(false));
    }, 300);

    return () => clearTimeout(timer);
  }, [type, principal, tenureMonths]);

  const impliedAnnualRate = useMemo(() => {
    if (!calc || !calc.interestEarned || !principal || !tenureMonths) return null;
    const principalNum = Number(principal);
    const tenureNum = Number(tenureMonths);
    if (!principalNum || !tenureNum) return null;
    const rate = (Number(calc.interestEarned) / principalNum) * (12 / tenureNum) * 100;
    return rate;
  }, [calc, principal, tenureMonths]);

  const handleBook = async (e) => {
    e.preventDefault();
    setBookError('');
    setBookSuccess('');

    const principalNum = Number(principal);
    const tenureNum = Number(tenureMonths);

    if (!fromAccountId) {
      setBookError('Please select a source account');
      return;
    }
    if (!principalNum || principalNum < 500) {
      setBookError('Minimum investment amount is ₹500');
      return;
    }

    setBooking(true);
    try {
      await investmentService.book({
        investmentType: type,
        fromAccountId: Number(fromAccountId),
        principalAmount: principalNum,
        tenureMonths: tenureNum,
      });
      setBookSuccess(`${type} booked successfully for ${currency(principalNum)}`);
      loadInvestments();
    } catch (err) {
      setBookError(err.response?.data?.message || 'Failed to book investment. Please try again.');
    } finally {
      setBooking(false);
    }
  };

  const statusAccent = (status) => {
    switch ((status || '').toUpperCase()) {
      case 'ACTIVE':
        return 'text-accent-emerald bg-accent-emerald/10 border-accent-emerald/20';
      case 'MATURED':
        return 'text-accent-cyan bg-accent-cyan/10 border-accent-cyan/20';
      case 'CLOSED':
      case 'CANCELLED':
        return 'text-accent-rose bg-accent-rose/10 border-accent-rose/20';
      default:
        return 'text-zinc-400 bg-white/5 border-white/10';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <PiggyBank size={24} className="text-accent-emerald" />
          Wealth Management
        </h1>
        <p className="text-sm text-zinc-500 mt-1">Grow your savings with Fixed and Recurring Deposits</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Calculator + booking form */}
        <div className="lg:col-span-3 glass-card p-6 animate-slide-up">
          <div className="flex items-center gap-2 mb-6">
            <div className="h-9 w-9 rounded-xl bg-accent-purple/10 text-accent-purple flex items-center justify-center">
              <Sparkles size={16} />
            </div>
            <h2 className="text-lg font-semibold text-white">Investment Calculator</h2>
          </div>

          <div className="flex gap-2 mb-6">
            {['FD', 'RD'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`flex-1 rounded-xl px-4 py-3 text-sm font-semibold border transition-all ${
                  type === t
                    ? 'bg-accent-emerald/10 text-accent-emerald border-accent-emerald/30 shadow-glow'
                    : 'bg-base-900 text-zinc-400 border-white/10 hover:text-zinc-200'
                }`}
              >
                {t === 'FD' ? 'Fixed Deposit' : 'Recurring Deposit'}
              </button>
            ))}
          </div>

          <form onSubmit={handleBook} className="space-y-5">
            <div>
              <label className="label-text">
                {type === 'RD' ? 'Monthly Installment' : 'Principal Amount'}
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 text-sm">₹</span>
                <input
                  type="number"
                  min="500"
                  step="100"
                  required
                  className="input-field pl-8"
                  placeholder="10000"
                  value={principal}
                  onChange={(e) => setPrincipal(e.target.value)}
                />
              </div>
              <input
                type="range"
                min="500"
                max="1000000"
                step="500"
                value={Math.min(Number(principal) || 0, 1000000)}
                onChange={(e) => setPrincipal(e.target.value)}
                className="w-full mt-3 accent-accent-emerald"
              />
            </div>

            <div>
              <label className="label-text">Tenure (Months)</label>
              <input
                type="number"
                min="1"
                max="120"
                required
                className="input-field"
                placeholder="12"
                value={tenureMonths}
                onChange={(e) => setTenureMonths(e.target.value)}
              />
              <div className="flex flex-wrap gap-2 mt-3">
                {TENURE_PRESETS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTenureMonths(m)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      Number(tenureMonths) === m
                        ? 'bg-accent-cyan/10 text-accent-cyan border-accent-cyan/30'
                        : 'bg-base-900 text-zinc-500 border-white/10 hover:text-zinc-300'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label-text">Source Account</label>
              <div className="relative">
                <Wallet size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                <select
                  required
                  className="input-field pl-10"
                  value={fromAccountId}
                  onChange={(e) => setFromAccountId(e.target.value)}
                >
                  <option value="" disabled>
                    {accounts.length ? 'Select an account' : 'No accounts available'}
                  </option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {(a.accountNumber || a.accountType || `Account #${a.id}`)} · {currency(a.balance)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Live calculation preview */}
            <div className="rounded-2xl bg-base-900/70 border border-white/5 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Projected Returns
                </span>
                {calcLoading && <Spinner size={16} />}
              </div>

              {calcError && (
                <div className="flex items-center gap-2 text-xs text-accent-rose">
                  <AlertCircle size={14} />
                  {calcError}
                </div>
              )}

              {!calcError && calc && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-[11px] text-zinc-500">Maturity Amount</div>
                    <div className="text-lg font-bold text-white">{currency(calc.maturityAmount)}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-zinc-500">Interest Earned</div>
                    <div className="text-lg font-bold text-accent-emerald">{currency(calc.interestEarned)}</div>
                  </div>
                  {impliedAnnualRate !== null && (
                    <div>
                      <div className="text-[11px] text-zinc-500">Effective Annual Rate</div>
                      <div className="text-sm font-semibold text-accent-cyan">
                        {impliedAnnualRate.toFixed(2)}%
                      </div>
                    </div>
                  )}
                  {calc.taxDeducted != null && Number(calc.taxDeducted) > 0 && (
                    <div>
                      <div className="text-[11px] text-zinc-500">Tax Deducted (TDS)</div>
                      <div className="text-sm font-semibold text-accent-rose">
                        {currency(calc.taxDeducted)}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {!calcError && !calc && !calcLoading && (
                <p className="text-xs text-zinc-600">Enter a principal amount and tenure to see projected returns.</p>
              )}
            </div>

            {bookError && (
              <div className="flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
                <AlertCircle size={16} />
                {bookError}
              </div>
            )}
            {bookSuccess && (
              <div className="flex items-center gap-2 text-sm text-accent-emerald bg-accent-emerald/10 border border-accent-emerald/20 rounded-xl px-4 py-3">
                <CheckCircle2 size={16} />
                {bookSuccess}
              </div>
            )}

            <button type="submit" disabled={booking} className="btn-primary w-full">
              {booking ? 'Booking…' : `Book ${type === 'RD' ? 'Recurring Deposit' : 'Fixed Deposit'}`}
            </button>
          </form>
        </div>

        {/* Summary stats */}
        <div className="lg:col-span-2 grid grid-cols-2 gap-4 content-start">
          <StatCard
            label="Total Investments"
            value={investments.length}
            icon={Landmark}
            accent="purple"
          />
          <StatCard
            label="Active"
            value={investments.filter((i) => (i.status || '').toUpperCase() === 'ACTIVE').length}
            icon={TrendingUp}
            accent="emerald"
          />
          <StatCard
            label="Total Principal"
            value={currency(investments.reduce((sum, i) => sum + Number(i.principalAmount || 0), 0))}
            icon={Wallet}
            accent="cyan"
          />
          <StatCard
            label="Total Interest"
            value={currency(investments.reduce((sum, i) => sum + Number(i.interestEarned || 0), 0))}
            icon={Percent}
            accent="amber"
          />
        </div>
      </div>

      {/* Existing investments list */}
      <div className="glass-card p-6 animate-slide-up">
        <h2 className="text-lg font-semibold text-white mb-4">Your Investments</h2>

        {listLoading && (
          <div className="flex items-center justify-center py-12">
            <Spinner size={28} />
          </div>
        )}

        {!listLoading && listError && (
          <div className="flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
            <AlertCircle size={16} />
            {listError}
          </div>
        )}

        {!listLoading && !listError && investments.length === 0 && (
          <div className="text-center py-12 text-zinc-500">
            <PiggyBank size={32} className="mx-auto mb-3 text-zinc-700" />
            <p className="text-sm">No investments yet. Book your first FD or RD above.</p>
          </div>
        )}

        {!listLoading && !listError && investments.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {investments.map((inv) => (
              <div key={inv.id} className="rounded-2xl bg-base-900/70 border border-white/5 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-white flex items-center gap-2">
                    <PiggyBank size={14} className="text-accent-emerald" />
                    {inv.investmentType}
                  </span>
                  <span
                    className={`text-[11px] font-medium px-2 py-1 rounded-full border ${statusAccent(inv.status)}`}
                  >
                    {inv.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="text-zinc-500">Principal</div>
                    <div className="text-zinc-200 font-medium">{currency(inv.principalAmount)}</div>
                  </div>
                  <div>
                    <div className="text-zinc-500">Interest Rate</div>
                    <div className="text-zinc-200 font-medium">
                      {inv.interestRate != null ? `${Number(inv.interestRate).toFixed(2)}%` : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500">Tenure</div>
                    <div className="text-zinc-200 font-medium">{inv.tenureMonths} months</div>
                  </div>
                  <div>
                    <div className="text-zinc-500">Maturity Amount</div>
                    <div className="text-accent-emerald font-medium">{currency(inv.maturityAmount)}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-zinc-500 pt-2 border-t border-white/5">
                  <CalendarDays size={12} />
                  {inv.startDate} → {inv.maturityDate}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
