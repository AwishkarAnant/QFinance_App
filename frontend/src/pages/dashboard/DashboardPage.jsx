import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet, Landmark, CreditCard, Gauge, TrendingUp, TrendingDown, PiggyBank,
  AlertCircle, ArrowLeftRight, CalendarClock, ArrowUpRight, ArrowDownRight, Receipt,
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell,
} from 'recharts';
import { dashboardService } from '../../services/dashboardService';
import Spinner from '../../components/common/Spinner';
import StatCard from '../../components/common/StatCard';
import { formatCurrency, formatDateTime } from '../../utils/format';

const CATEGORY_COLORS = ['#10e39c', '#22d3ee', '#a855f7', '#f5b93f', '#fb5878'];

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card px-3 py-2 text-xs space-y-1 border border-white/10">
      {label && <div className="text-zinc-400 font-medium">{label}</div>}
      {payload.map((p) => (
        <div key={p.dataKey || p.name} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color || p.fill }} />
          <span className="text-zinc-400">{p.name}</span>
          <span className="text-white font-medium">{formatCurrency(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    dashboardService
      .get()
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.message || 'Failed to load dashboard');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const totalBalance = useMemo(
    () => Number(data?.savingsBalance || 0) + Number(data?.currentBalance || 0),
    [data]
  );

  const categoryTotal = useMemo(
    () => (data?.categoryDistribution || []).reduce((sum, c) => sum + Number(c.amount || 0), 0),
    [data]
  );

  if (loading) {
    return (
      <div className="glass-card p-16 flex items-center justify-center">
        <Spinner size={32} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card p-6 flex items-center gap-2 text-sm text-accent-rose">
        <AlertCircle size={16} />
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Gauge size={22} className="text-accent-emerald" />
            Dashboard
          </h1>
          <p className="text-sm text-zinc-500 mt-1">Your complete financial overview at a glance.</p>
        </div>
        <Link to="/transfer" className="btn-primary">
          <ArrowLeftRight size={16} />
          New Transfer
        </Link>
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Net Worth"
          value={formatCurrency(data?.netWorth)}
          icon={TrendingUp}
          accent="emerald"
          sub="Assets minus liabilities"
        />
        <StatCard
          label="Total Balance"
          value={formatCurrency(totalBalance)}
          icon={Wallet}
          accent="cyan"
          sub="Savings + Current"
        />
        <StatCard
          label="Credit Score"
          value={data?.creditScore ?? '—'}
          icon={Gauge}
          accent="purple"
          sub={data?.creditScore >= 750 ? 'Excellent standing' : 'Track your score'}
        />
        <StatCard
          label="Monthly Spending"
          value={formatCurrency(data?.monthlySpending)}
          icon={TrendingDown}
          accent="rose"
          sub={`Income ${formatCurrency(data?.monthlyIncome)}`}
        />
      </div>

      {/* Secondary stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Loan Outstanding" value={formatCurrency(data?.loanOutstanding)} icon={Landmark} accent="amber" />
        <StatCard label="Credit Card Outstanding" value={formatCurrency(data?.creditCardOutstanding)} icon={CreditCard} accent="rose" />
        <StatCard
          label="Total Invested"
          value={formatCurrency(data?.investmentSummary?.totalInvested)}
          icon={PiggyBank}
          accent="emerald"
          sub={`${data?.investmentSummary?.fdCount ?? 0} FD · ${data?.investmentSummary?.rdCount ?? 0} RD`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Income vs Expense */}
        <div className="lg:col-span-3 glass-card p-6 animate-slide-up">
          <h2 className="text-lg font-semibold text-white mb-4">Income vs Expense</h2>
          {data?.incomeVsExpense?.length ? (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={data.incomeVsExpense} margin={{ left: -20, right: 10 }}>
                <defs>
                  <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10e39c" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#10e39c" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fb5878" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#fb5878" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#22222f" vertical={false} />
                <XAxis dataKey="month" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12, color: '#a1a1aa' }} />
                <Area type="monotone" dataKey="income" name="Income" stroke="#10e39c" strokeWidth={2} fill="url(#incomeFill)" />
                <Area type="monotone" dataKey="expense" name="Expense" stroke="#fb5878" strokeWidth={2} fill="url(#expenseFill)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[280px] flex items-center justify-center text-sm text-zinc-500">No trend data yet</div>
          )}
        </div>

        {/* Category distribution */}
        <div className="lg:col-span-2 glass-card p-6 animate-slide-up">
          <h2 className="text-lg font-semibold text-white mb-4">Spending by Category</h2>
          {data?.categoryDistribution?.length ? (
            <>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={data.categoryDistribution}
                    dataKey="amount"
                    nameKey="category"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={2}
                    strokeWidth={2}
                    stroke="#0f0f17"
                  >
                    {data.categoryDistribution.map((entry, idx) => (
                      <Cell key={entry.category} fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-2">
                {data.categoryDistribution.map((entry, idx) => (
                  <div key={entry.category} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }}
                      />
                      <span className="text-zinc-400">{entry.category}</span>
                    </div>
                    <span className="text-zinc-200 font-medium">
                      {categoryTotal ? ((Number(entry.amount) / categoryTotal) * 100).toFixed(0) : 0}%
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-sm text-zinc-500">No category data yet</div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Upcoming bills */}
        <div className="lg:col-span-2 glass-card p-6 animate-slide-up">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <CalendarClock size={18} className="text-accent-amber" />
            Upcoming Bills
          </h2>
          {data?.upcomingBills?.length ? (
            <div className="space-y-3">
              {data.upcomingBills.map((bill, idx) => (
                <div key={`${bill.name}-${idx}`} className="flex items-center justify-between text-sm border-b border-white/5 pb-3 last:border-0 last:pb-0">
                  <div>
                    <div className="text-zinc-200 font-medium">{bill.name}</div>
                    <div className="text-xs text-zinc-500">{bill.type} · Due {bill.dueDate}</div>
                  </div>
                  <div className="text-white font-semibold">{formatCurrency(bill.amount)}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center text-sm text-zinc-500">No upcoming bills</div>
          )}
        </div>

        {/* Recent transactions */}
        <div className="lg:col-span-3 glass-card p-6 animate-slide-up">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Receipt size={18} className="text-accent-cyan" />
              Recent Transactions
            </h2>
            <Link to="/transactions" className="text-xs text-accent-emerald hover:underline">
              View all
            </Link>
          </div>
          {data?.recentTransactions?.length ? (
            <div className="space-y-3">
              {data.recentTransactions.map((txn) => {
                const isCredit = (txn.txnType || '').toUpperCase() === 'CREDIT';
                return (
                  <div key={txn.id} className="flex items-center justify-between text-sm border-b border-white/5 pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center gap-3">
                      <div className={`h-9 w-9 rounded-xl flex items-center justify-center ${isCredit ? 'bg-accent-emerald/10 text-accent-emerald' : 'bg-accent-rose/10 text-accent-rose'}`}>
                        {isCredit ? <ArrowDownRight size={16} /> : <ArrowUpRight size={16} />}
                      </div>
                      <div>
                        <div className="text-zinc-200 font-medium">{txn.merchant || txn.payeeName || 'Transaction'}</div>
                        <div className="text-xs text-zinc-500">{txn.category || txn.protocol} · {formatDateTime(txn.createdAt)}</div>
                      </div>
                    </div>
                    <div className={`font-semibold ${isCredit ? 'text-accent-emerald' : 'text-accent-rose'}`}>
                      {isCredit ? '+' : '-'}{formatCurrency(txn.amount)}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-10 text-center text-sm text-zinc-500">No recent transactions</div>
          )}
        </div>
      </div>
    </div>
  );
}
