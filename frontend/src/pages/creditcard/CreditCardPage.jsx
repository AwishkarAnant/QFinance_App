import { useEffect, useMemo, useState } from 'react';
import {
  CreditCard, Wallet, CalendarClock, Gift, IndianRupee,
  AlertCircle, CheckCircle2, ShoppingBag, ChevronLeft, ChevronRight,
} from 'lucide-react';
import { cardService } from '../../services/cardService';
import { accountService } from '../../services/accountService';
import Modal from '../../components/common/Modal';
import Spinner from '../../components/common/Spinner';
import StatCard from '../../components/common/StatCard';

const currency = (value) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(
    Number(value ?? 0)
  );

const formatDate = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatDateTime = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
};

const statusStyles = {
  SUCCESS: 'text-accent-emerald bg-accent-emerald/10',
  COMPLETED: 'text-accent-emerald bg-accent-emerald/10',
  PENDING: 'text-accent-amber bg-accent-amber/10',
  FAILED: 'text-accent-rose bg-accent-rose/10',
  DECLINED: 'text-accent-rose bg-accent-rose/10',
};

export default function CreditCardPage() {
  const [cards, setCards] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loadingCards, setLoadingCards] = useState(true);
  const [cardsError, setCardsError] = useState('');

  const [transactions, setTransactions] = useState([]);
  const [loadingTxns, setLoadingTxns] = useState(false);
  const [txnsError, setTxnsError] = useState('');

  const [accounts, setAccounts] = useState([]);

  const [payOpen, setPayOpen] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payAccountId, setPayAccountId] = useState('');
  const [paySubmitting, setPaySubmitting] = useState(false);
  const [payError, setPayError] = useState('');
  const [paySuccess, setPaySuccess] = useState('');

  const activeCard = cards[activeIndex];

  useEffect(() => {
    let cancelled = false;
    setLoadingCards(true);
    setCardsError('');
    cardService
      .list()
      .then((data) => {
        if (cancelled) return;
        setCards(data || []);
      })
      .catch((err) => {
        if (cancelled) return;
        setCardsError(err.response?.data?.message || 'Unable to load credit cards');
      })
      .finally(() => {
        if (!cancelled) setLoadingCards(false);
      });

    accountService
      .list()
      .then((data) => {
        if (cancelled) return;
        setAccounts(data || []);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!activeCard) {
      setTransactions([]);
      return;
    }
    let cancelled = false;
    setLoadingTxns(true);
    setTxnsError('');
    cardService
      .transactions(activeCard.id)
      .then((data) => {
        if (cancelled) return;
        setTransactions(data || []);
      })
      .catch((err) => {
        if (cancelled) return;
        setTxnsError(err.response?.data?.message || 'Unable to load recent purchases');
      })
      .finally(() => {
        if (!cancelled) setLoadingTxns(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeCard?.id]);

  const utilization = useMemo(() => {
    if (!activeCard?.creditLimit || Number(activeCard.creditLimit) === 0) return 0;
    return Math.min(100, Math.round((Number(activeCard.outstanding ?? 0) / Number(activeCard.creditLimit)) * 100));
  }, [activeCard]);

  const openPayModal = () => {
    setPayError('');
    setPaySuccess('');
    setPayAmount(activeCard?.minimumDue ? String(activeCard.minimumDue) : '');
    setPayAccountId(accounts[0]?.id ? String(accounts[0].id) : '');
    setPayOpen(true);
  };

  const closePayModal = () => {
    if (paySubmitting) return;
    setPayOpen(false);
  };

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    if (!activeCard) return;
    setPayError('');
    setPaySuccess('');

    if (!payAccountId) {
      setPayError('Please select an account to pay from');
      return;
    }
    const amountNum = Number(payAmount);
    if (!amountNum || amountNum <= 0) {
      setPayError('Enter a valid amount');
      return;
    }

    setPaySubmitting(true);
    try {
      const updated = await cardService.payBill(activeCard.id, {
        fromAccountId: Number(payAccountId),
        amount: amountNum,
      });
      setCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setPaySuccess('Payment successful');
      setTimeout(() => setPayOpen(false), 1200);
    } catch (err) {
      setPayError(err.response?.data?.message || 'Payment failed. Please try again.');
    } finally {
      setPaySubmitting(false);
    }
  };

  if (loadingCards) {
    return (
      <div className="flex items-center justify-center py-24">
        <Spinner size={32} />
      </div>
    );
  }

  if (cardsError) {
    return (
      <div className="flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
        <AlertCircle size={16} />
        {cardsError}
      </div>
    );
  }

  if (!cards.length) {
    return (
      <div className="glass-card p-10 flex flex-col items-center text-center gap-3 animate-fade-in">
        <div className="h-14 w-14 rounded-2xl bg-accent-purple/10 flex items-center justify-center">
          <CreditCard size={26} className="text-accent-purple" />
        </div>
        <h2 className="text-lg font-semibold text-white">No credit cards found</h2>
        <p className="text-sm text-zinc-500 max-w-sm">
          You don't have any credit cards linked to your account yet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Credit Cards</h1>
          <p className="text-sm text-zinc-500 mt-1">Manage your cards, bills and rewards</p>
        </div>
        {cards.length > 1 && (
          <div className="flex items-center gap-2">
            <button
              className="h-9 w-9 rounded-xl bg-base-800 border border-white/10 text-zinc-300 hover:bg-base-700 flex items-center justify-center disabled:opacity-40"
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              disabled={activeIndex === 0}
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-xs text-zinc-500">
              {activeIndex + 1} / {cards.length}
            </span>
            <button
              className="h-9 w-9 rounded-xl bg-base-800 border border-white/10 text-zinc-300 hover:bg-base-700 flex items-center justify-center disabled:opacity-40"
              onClick={() => setActiveIndex((i) => Math.min(cards.length - 1, i + 1))}
              disabled={activeIndex === cards.length - 1}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {cards.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {cards.map((c, idx) => (
            <button
              key={c.id}
              onClick={() => setActiveIndex(idx)}
              className={`shrink-0 px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
                idx === activeIndex
                  ? 'bg-accent-emerald/10 text-accent-emerald border-accent-emerald/20'
                  : 'bg-base-800 text-zinc-400 border-white/10 hover:text-zinc-100'
              }`}
            >
              {c.cardVariant || c.cardType || 'Card'} · {c.cardNumberMasked?.slice(-4)}
            </button>
          ))}
        </div>
      )}

      {/* Mock card visual */}
      <div className="relative w-full max-w-md rounded-2xl p-6 bg-gradient-to-br from-accent-purple via-accent-purple to-accent-cyan shadow-glowPurple overflow-hidden">
        <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-black/20 blur-2xl" />
        <div className="relative flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-white/70">{activeCard.cardType || 'Credit Card'}</p>
            <p className="text-sm font-semibold text-white mt-0.5">{activeCard.cardVariant || 'Hot Food Bank'}</p>
          </div>
          <CreditCard size={28} className="text-white/80" />
        </div>

        <div className="relative mt-8 text-xl tracking-[0.2em] font-mono text-white">
          {activeCard.cardNumberMasked}
        </div>

        <div className="relative mt-6 flex items-end justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-white/60">Status</p>
            <p className="text-sm font-medium text-white">{activeCard.status || '—'}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wider text-white/60">Expires</p>
            <p className="text-sm font-medium text-white">
              {activeCard.expiryDate
                ? new Date(activeCard.expiryDate).toLocaleDateString('en-IN', { month: '2-digit', year: '2-digit' })
                : '—'}
            </p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Outstanding" value={currency(activeCard.outstanding)} icon={IndianRupee} accent="rose" />
        <StatCard label="Minimum Due" value={currency(activeCard.minimumDue)} icon={Wallet} accent="amber" />
        <StatCard label="Bill Due Date" value={formatDate(activeCard.billDueDate)} icon={CalendarClock} accent="cyan" />
        <StatCard label="Reward Points" value={activeCard.rewardPoints ?? 0} icon={Gift} accent="purple" />
      </div>

      {/* Limit + pay */}
      <div className="glass-card p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="flex-1">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-zinc-400">Credit utilised</span>
            <span className="text-zinc-300 font-medium">
              {currency(activeCard.outstanding)} / {currency(activeCard.creditLimit)}
            </span>
          </div>
          <div className="h-2 rounded-full bg-base-800 overflow-hidden">
            <div
              className={`h-full rounded-full ${
                utilization > 80 ? 'bg-accent-rose' : utilization > 50 ? 'bg-accent-amber' : 'bg-accent-emerald'
              }`}
              style={{ width: `${utilization}%` }}
            />
          </div>
          <p className="text-xs text-zinc-500 mt-2">
            Available limit: {currency(activeCard.availableLimit)}
          </p>
        </div>
        <button className="btn-primary shrink-0" onClick={openPayModal}>
          <IndianRupee size={16} />
          Pay Bill
        </button>
      </div>

      {/* Transactions */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <ShoppingBag size={18} className="text-accent-cyan" />
          <h2 className="text-lg font-semibold text-white">Recent Purchases</h2>
        </div>

        {loadingTxns ? (
          <div className="flex items-center justify-center py-10">
            <Spinner size={24} />
          </div>
        ) : txnsError ? (
          <div className="flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
            <AlertCircle size={16} />
            {txnsError}
          </div>
        ) : !transactions.length ? (
          <p className="text-sm text-zinc-500 py-6 text-center">No purchases recorded for this card yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-zinc-500 border-b border-white/5">
                  <th className="py-2 pr-4 font-medium">Merchant</th>
                  <th className="py-2 pr-4 font-medium">Category</th>
                  <th className="py-2 pr-4 font-medium">Date</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pl-4 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id} className="border-b border-white/5 last:border-0">
                    <td className="py-3 pr-4 text-zinc-200 font-medium">{t.merchant}</td>
                    <td className="py-3 pr-4 text-zinc-400">{t.category}</td>
                    <td className="py-3 pr-4 text-zinc-400">{formatDateTime(t.createdAt)}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`px-2 py-1 rounded-lg text-xs font-medium ${
                          statusStyles[t.status] || 'text-zinc-400 bg-white/5'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="py-3 pl-4 text-right text-zinc-200 font-semibold">{currency(t.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={payOpen} onClose={closePayModal} title="Pay Credit Card Bill">
        <form onSubmit={handlePaySubmit} className="space-y-4">
          {payError && (
            <div className="flex items-center gap-2 text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/20 rounded-xl px-4 py-3">
              <AlertCircle size={16} />
              {payError}
            </div>
          )}
          {paySuccess && (
            <div className="flex items-center gap-2 text-sm text-accent-emerald bg-accent-emerald/10 border border-accent-emerald/20 rounded-xl px-4 py-3">
              <CheckCircle2 size={16} />
              {paySuccess}
            </div>
          )}

          <div>
            <label className="label-text">Pay From Account</label>
            <select
              className="input-field"
              value={payAccountId}
              onChange={(e) => setPayAccountId(e.target.value)}
              disabled={paySubmitting}
            >
              <option value="" disabled>
                Select account
              </option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.accountType} · {a.accountNumber} ({currency(a.balance)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-text">Amount</label>
            <div className="relative">
              <IndianRupee size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="number"
                min="1"
                step="0.01"
                required
                className="input-field pl-10"
                placeholder="0.00"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                disabled={paySubmitting}
              />
            </div>
            <div className="flex gap-2 mt-2">
              <button
                type="button"
                className="text-xs text-accent-emerald hover:underline"
                onClick={() => setPayAmount(String(activeCard.minimumDue ?? ''))}
              >
                Minimum due ({currency(activeCard.minimumDue)})
              </button>
              <span className="text-zinc-700">|</span>
              <button
                type="button"
                className="text-xs text-accent-emerald hover:underline"
                onClick={() => setPayAmount(String(activeCard.outstanding ?? ''))}
              >
                Total outstanding ({currency(activeCard.outstanding)})
              </button>
            </div>
          </div>

          <button type="submit" disabled={paySubmitting} className="btn-primary w-full">
            {paySubmitting ? 'Processing…' : 'Confirm Payment'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
