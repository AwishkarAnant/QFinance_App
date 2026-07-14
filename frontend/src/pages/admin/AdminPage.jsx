import { useEffect, useState } from 'react';
import {
  Users, Landmark, ArrowLeftRight, ShieldCheck, ScrollText, KeyRound,
  Lock, CheckCircle2, XCircle, ChevronLeft, ChevronRight, Search, RefreshCw,
} from 'lucide-react';
import StatCard from '../../components/common/StatCard';
import Spinner from '../../components/common/Spinner';
import { adminService } from '../../services/adminService';
import { formatCurrency, formatDateTime, maskAccountNumber } from '../../utils/format';

const PAGE_SIZE = 20;

const STATUS_BADGE = {
  ACTIVE: 'text-accent-emerald bg-accent-emerald/10 border-accent-emerald/20',
  SUCCESS: 'text-accent-emerald bg-accent-emerald/10 border-accent-emerald/20',
  LOCKED: 'text-accent-rose bg-accent-rose/10 border-accent-rose/20',
  FAILED: 'text-accent-rose bg-accent-rose/10 border-accent-rose/20',
  SUSPENDED: 'text-accent-rose bg-accent-rose/10 border-accent-rose/20',
  PENDING_VERIFICATION: 'text-accent-amber bg-accent-amber/10 border-accent-amber/20',
  PENDING: 'text-accent-amber bg-accent-amber/10 border-accent-amber/20',
  FAILURE: 'text-accent-rose bg-accent-rose/10 border-accent-rose/20',
};

function StatusBadge({ status }) {
  if (!status) return <span className="text-zinc-500">-</span>;
  const cls = STATUS_BADGE[status] || 'text-zinc-400 bg-white/5 border-white/10';
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border ${cls}`}>
      {status}
    </span>
  );
}

function Th({ children }) {
  return (
    <th className="text-left text-xs font-medium uppercase tracking-wider text-zinc-500 px-4 py-3 whitespace-nowrap">
      {children}
    </th>
  );
}

function Td({ children, className = '' }) {
  return <td className={`px-4 py-3 text-sm text-zinc-200 whitespace-nowrap ${className}`}>{children}</td>;
}

function Pager({ page, totalPages, totalElements, onPrev, onNext }) {
  if (totalElements === 0) return null;
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-white/5 text-xs text-zinc-500">
      <span>
        Page {page + 1} of {Math.max(totalPages, 1)} · {totalElements} total
      </span>
      <div className="flex items-center gap-2">
        <button
          onClick={onPrev}
          disabled={page <= 0}
          className="p-1.5 rounded-lg border border-white/10 text-zinc-400 hover:text-zinc-100 hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronLeft size={14} />
        </button>
        <button
          onClick={onNext}
          disabled={page + 1 >= totalPages}
          className="p-1.5 rounded-lg border border-white/10 text-zinc-400 hover:text-zinc-100 hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

function EmptyState({ label }) {
  return <div className="px-4 py-10 text-center text-sm text-zinc-500">No {label} found.</div>;
}

function SectionShell({ title, icon: Icon, right, children }) {
  return (
    <div className="glass-card overflow-hidden animate-slide-up">
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/5">
        <div className="flex items-center gap-2 text-white font-semibold text-sm">
          {Icon && <Icon size={16} className="text-accent-purple" />}
          {title}
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}

function usePagedData(fetcher, deps = []) {
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ content: [], totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    fetcher(page)
      .then((res) => {
        if (cancelled) return;
        setData({
          content: res?.content ?? [],
          totalPages: res?.totalPages ?? 0,
          totalElements: res?.totalElements ?? 0,
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.response?.data?.message || 'Failed to load data');
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, ...deps]);

  return { page, setPage, ...data, loading, error };
}

function UsersTab() {
  const [search, setSearch] = useState('');
  const [committedSearch, setCommittedSearch] = useState('');
  const { page, setPage, content, totalPages, totalElements, loading, error } = usePagedData(
    (p) => adminService.users({ page: p, size: PAGE_SIZE, search: committedSearch || undefined }),
    [committedSearch]
  );

  return (
    <SectionShell
      title="Users"
      icon={Users}
      right={
        <form
          className="relative"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(0);
            setCommittedSearch(search.trim());
          }}
        >
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            className="input-field py-1.5 pl-8 pr-3 text-sm w-52"
            placeholder="Search users…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>
      }
    >
      {loading ? (
        <div className="flex justify-center py-10"><Spinner /></div>
      ) : error ? (
        <div className="px-4 py-6 text-sm text-accent-rose">{error}</div>
      ) : content.length === 0 ? (
        <EmptyState label="users" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <Th>Customer ID</Th>
                <Th>Name</Th>
                <Th>Email</Th>
                <Th>Phone</Th>
                <Th>Role</Th>
                <Th>Credit Score</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {content.map((u) => (
                <tr key={u.id} className="border-t border-white/5 hover:bg-white/[0.03]">
                  <Td className="font-mono text-xs text-zinc-400">{u.customerId}</Td>
                  <Td className="font-medium text-white">{u.fullName}</Td>
                  <Td className="text-zinc-400">{u.email}</Td>
                  <Td className="text-zinc-400">{u.phone}</Td>
                  <Td>{u.role}</Td>
                  <Td>{u.creditScore ?? '-'}</Td>
                  <Td><StatusBadge status={u.status} /></Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        onPrev={() => setPage((p) => Math.max(0, p - 1))}
        onNext={() => setPage((p) => p + 1)}
      />
    </SectionShell>
  );
}

function AccountsTab() {
  const { page, setPage, content, totalPages, totalElements, loading, error } = usePagedData((p) =>
    adminService.accounts({ page: p, size: PAGE_SIZE })
  );

  return (
    <SectionShell title="Accounts" icon={Landmark}>
      {loading ? (
        <div className="flex justify-center py-10"><Spinner /></div>
      ) : error ? (
        <div className="px-4 py-6 text-sm text-accent-rose">{error}</div>
      ) : content.length === 0 ? (
        <EmptyState label="accounts" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <Th>Account Number</Th>
                <Th>Type</Th>
                <Th>Owner</Th>
                <Th>Owner Email</Th>
                <Th>Balance</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {content.map((a) => (
                <tr key={a.id} className="border-t border-white/5 hover:bg-white/[0.03]">
                  <Td className="font-mono text-xs text-zinc-400">{maskAccountNumber(a.accountNumber)}</Td>
                  <Td>{a.accountType}</Td>
                  <Td className="font-medium text-white">{a.ownerName}</Td>
                  <Td className="text-zinc-400">{a.ownerEmail}</Td>
                  <Td className="font-medium text-accent-emerald">{formatCurrency(a.balance)}</Td>
                  <Td><StatusBadge status={a.status} /></Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        onPrev={() => setPage((p) => Math.max(0, p - 1))}
        onNext={() => setPage((p) => p + 1)}
      />
    </SectionShell>
  );
}

function TransactionsTab() {
  const { page, setPage, content, totalPages, totalElements, loading, error } = usePagedData((p) =>
    adminService.transactions({ page: p, size: PAGE_SIZE })
  );

  return (
    <SectionShell title="Transactions" icon={ArrowLeftRight}>
      {loading ? (
        <div className="flex justify-center py-10"><Spinner /></div>
      ) : error ? (
        <div className="px-4 py-6 text-sm text-accent-rose">{error}</div>
      ) : content.length === 0 ? (
        <EmptyState label="transactions" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <Th>Txn Ref</Th>
                <Th>Account</Th>
                <Th>Type</Th>
                <Th>Amount</Th>
                <Th>Payee / Merchant</Th>
                <Th>Category</Th>
                <Th>Status</Th>
                <Th>Date</Th>
              </tr>
            </thead>
            <tbody>
              {content.map((t) => (
                <tr key={t.id} className="border-t border-white/5 hover:bg-white/[0.03]">
                  <Td className="font-mono text-xs text-zinc-400">{t.txnRef}</Td>
                  <Td className="font-mono text-xs">{maskAccountNumber(t.accountNumber)}</Td>
                  <Td>{t.txnType}</Td>
                  <Td className="font-medium text-white">{formatCurrency(t.amount)}</Td>
                  <Td className="text-zinc-400">{t.payeeName || t.merchant || '-'}</Td>
                  <Td className="text-zinc-400">{t.category || '-'}</Td>
                  <Td><StatusBadge status={t.status} /></Td>
                  <Td className="text-zinc-500">{formatDateTime(t.createdAt)}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        onPrev={() => setPage((p) => Math.max(0, p - 1))}
        onNext={() => setPage((p) => p + 1)}
      />
    </SectionShell>
  );
}

function AuditLogsTab() {
  const { page, setPage, content, totalPages, totalElements, loading, error } = usePagedData((p) =>
    adminService.auditLogs({ page: p, size: PAGE_SIZE })
  );

  return (
    <SectionShell title="Audit Logs" icon={ScrollText}>
      {loading ? (
        <div className="flex justify-center py-10"><Spinner /></div>
      ) : error ? (
        <div className="px-4 py-6 text-sm text-accent-rose">{error}</div>
      ) : content.length === 0 ? (
        <EmptyState label="audit logs" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <Th>User</Th>
                <Th>Action</Th>
                <Th>Entity</Th>
                <Th>Details</Th>
                <Th>IP Address</Th>
                <Th>Date</Th>
              </tr>
            </thead>
            <tbody>
              {content.map((l) => (
                <tr key={l.id} className="border-t border-white/5 hover:bg-white/[0.03]">
                  <Td className="text-zinc-400">{l.userEmail || '-'}</Td>
                  <Td className="font-medium text-white">{l.action}</Td>
                  <Td className="text-zinc-400">
                    {l.entityName}
                    {l.entityId ? ` #${l.entityId}` : ''}
                  </Td>
                  <Td className="text-zinc-500 max-w-xs truncate">{l.details || '-'}</Td>
                  <Td className="font-mono text-xs text-zinc-500">{l.ipAddress || '-'}</Td>
                  <Td className="text-zinc-500">{formatDateTime(l.createdAt)}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        onPrev={() => setPage((p) => Math.max(0, p - 1))}
        onNext={() => setPage((p) => p + 1)}
      />
    </SectionShell>
  );
}

function LoginHistoryTab() {
  const [statusFilter, setStatusFilter] = useState('');
  const { page, setPage, content, totalPages, totalElements, loading, error } = usePagedData(
    (p) => adminService.loginHistory({ page: p, size: PAGE_SIZE, status: statusFilter || undefined }),
    [statusFilter]
  );

  return (
    <SectionShell
      title="Login History"
      icon={KeyRound}
      right={
        <select
          className="input-field py-1.5 px-3 text-sm w-40"
          value={statusFilter}
          onChange={(e) => {
            setPage(0);
            setStatusFilter(e.target.value);
          }}
        >
          <option value="">All statuses</option>
          <option value="SUCCESS">Success</option>
          <option value="FAILED">Failed</option>
        </select>
      }
    >
      {loading ? (
        <div className="flex justify-center py-10"><Spinner /></div>
      ) : error ? (
        <div className="px-4 py-6 text-sm text-accent-rose">{error}</div>
      ) : content.length === 0 ? (
        <EmptyState label="login history" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <Th>Email Attempted</Th>
                <Th>Device</Th>
                <Th>IP Address</Th>
                <Th>Status</Th>
                <Th>Failure Reason</Th>
                <Th>Date</Th>
              </tr>
            </thead>
            <tbody>
              {content.map((h) => {
                const failed = h.status !== 'SUCCESS';
                return (
                  <tr key={h.id} className={`border-t border-white/5 hover:bg-white/[0.03] ${failed ? 'bg-accent-rose/[0.03]' : ''}`}>
                    <Td className="text-zinc-200">{h.emailAttempted}</Td>
                    <Td className="text-zinc-500 max-w-[12rem] truncate">{h.deviceInfo || '-'}</Td>
                    <Td className="font-mono text-xs text-zinc-500">{h.ipAddress || '-'}</Td>
                    <Td>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border ${
                          failed
                            ? 'text-accent-rose bg-accent-rose/10 border-accent-rose/20'
                            : 'text-accent-emerald bg-accent-emerald/10 border-accent-emerald/20'
                        }`}
                      >
                        {failed ? <XCircle size={12} /> : <CheckCircle2 size={12} />}
                        {h.status}
                      </span>
                    </Td>
                    <Td className="text-zinc-500">{h.failureReason || '-'}</Td>
                    <Td className="text-zinc-500">{formatDateTime(h.createdAt)}</Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Pager
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        onPrev={() => setPage((p) => Math.max(0, p - 1))}
        onNext={() => setPage((p) => p + 1)}
      />
    </SectionShell>
  );
}

const TABS = [
  { key: 'users', label: 'Users', icon: Users, Component: UsersTab },
  { key: 'accounts', label: 'Accounts', icon: Landmark, Component: AccountsTab },
  { key: 'transactions', label: 'Transactions', icon: ArrowLeftRight, Component: TransactionsTab },
  { key: 'audit', label: 'Audit Logs', icon: ScrollText, Component: AuditLogsTab },
  { key: 'logins', label: 'Login History', icon: KeyRound, Component: LoginHistoryTab },
];

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('users');
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setSummaryLoading(true);
    setSummaryError('');
    adminService
      .summary()
      .then((data) => !cancelled && setSummary(data))
      .catch((err) => !cancelled && setSummaryError(err.response?.data?.message || 'Failed to load summary'))
      .finally(() => !cancelled && setSummaryLoading(false));
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const ActiveComponent = TABS.find((t) => t.key === activeTab)?.Component;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-accent-purple to-accent-cyan flex items-center justify-center">
            <ShieldCheck size={22} className="text-base-950" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Admin Panel</h1>
            <p className="text-sm text-zinc-500">Manage users, accounts, and monitor system activity</p>
          </div>
        </div>
        <button className="btn-secondary text-sm" onClick={() => setRefreshKey((k) => k + 1)}>
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {summaryLoading ? (
        <div className="flex justify-center py-10"><Spinner /></div>
      ) : summaryError ? (
        <div className="glass-card p-4 text-sm text-accent-rose">{summaryError}</div>
      ) : summary ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          <StatCard label="Total Users" value={summary.totalUsers} icon={Users} accent="emerald" />
          <StatCard label="Active Users" value={summary.activeUsers} icon={CheckCircle2} accent="cyan" />
          <StatCard label="Locked Users" value={summary.lockedUsers} icon={Lock} accent="rose" />
          <StatCard label="Total Accounts" value={summary.totalAccounts} icon={Landmark} accent="purple" />
          <StatCard label="Txns Today" value={summary.totalTransactionsToday} icon={ArrowLeftRight} accent="emerald" />
          <StatCard label="Total Loans" value={summary.totalLoans} icon={Landmark} accent="amber" />
          <StatCard label="Total Cards" value={summary.totalCards} icon={ShieldCheck} accent="cyan" />
          <StatCard
            label="Failed Logins (24h)"
            value={summary.failedLoginsLast24h}
            icon={XCircle}
            accent="rose"
          />
        </div>
      ) : null}

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === key
                ? 'bg-accent-purple/10 text-accent-purple border border-accent-purple/20'
                : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5 border border-transparent'
            }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      {ActiveComponent && <ActiveComponent key={`${activeTab}-${refreshKey}`} />}
    </div>
  );
}
