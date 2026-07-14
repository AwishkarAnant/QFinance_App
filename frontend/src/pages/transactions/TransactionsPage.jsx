import { useEffect, useState } from 'react';
import {
  History, Search, Download, ChevronLeft, ChevronRight, ArrowUpRight, ArrowDownRight,
  AlertCircle, Filter,
} from 'lucide-react';
import { transactionService } from '../../services/transactionService';
import api from '../../services/api';
import Spinner from '../../components/common/Spinner';
import { formatCurrency, formatDateTime } from '../../utils/format';

const TXN_TYPES = ['', 'CREDIT', 'DEBIT'];
const STATUSES = ['', 'SUCCESS', 'PENDING', 'FAILED'];

const statusStyles = {
  SUCCESS: 'text-accent-emerald bg-accent-emerald/10 border-accent-emerald/20',
  PENDING: 'text-accent-amber bg-accent-amber/10 border-accent-amber/20',
  FAILED: 'text-accent-rose bg-accent-rose/10 border-accent-rose/20',
};

export default function TransactionsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [txnType, setTxnType] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [size] = useState(15);
  const [exporting, setExporting] = useState(false);

  const load = () => {
    setLoading(true);
    setError('');
    transactionService
      .list({
        page,
        size,
        search: search.trim() || undefined,
        txnType: txnType || undefined,
        status: status || undefined,
      })
      .then((res) => setData(res))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load transactions'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [page, txnType, status]);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(0);
      load();
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const handleExport = async (format) => {
    setExporting(true);
    try {
      const params = { txnType: txnType || undefined, status: status || undefined };
      const query = new URLSearchParams({ format, ...Object.fromEntries(Object.entries(params).filter(([, v]) => v)) }).toString();
      const res = await api.get(`/transactions/export?${query}`, { responseType: 'blob' });
      const blob = new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `transactions.${format === 'excel' ? 'xlsx' : format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setError('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const totalPages = data?.totalPages ?? 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <History size={22} className="text-accent-emerald" />
            Transactions
          </h1>
          <p className="text-sm text-zinc-500 mt-1">View, search and export your transaction history.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => handleExport('csv')} disabled={exporting} className="btn-secondary">
            <Download size={16} />
            CSV
          </button>
          <button onClick={() => handleExport('excel')} disabled={exporting} className="btn-secondary">
            <Download size={16} />
            Excel
          </button>
          <button onClick={() => handleExport('pdf')} disabled={exporting} className="btn-secondary">
            <Download size={16} />
            PDF
          </button>
        </div>
      </div>

      <div className="glass-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            className="input-field pl-10"
            placeholder="Search merchant, payee, remarks…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-zinc-500 hidden sm:block" />
          <select
            className="input-field w-auto"
            value={txnType}
            onChange={(e) => {
              setTxnType(e.target.value);
              setPage(0);
            }}
          >
            {TXN_TYPES.map((t) => (
              <option key={t} value={t}>{t || 'All Types'}</option>
            ))}
          </select>
          <select
            className="input-field w-auto"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(0);
            }}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s || 'All Statuses'}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="glass-card p-16 flex items-center justify-center">
          <Spinner size={32} />
        </div>
      ) : error ? (
        <div className="glass-card p-6 flex items-center gap-2 text-sm text-accent-rose">
          <AlertCircle size={16} />
          {error}
        </div>
      ) : !data?.content?.length ? (
        <div className="glass-card p-16 text-center text-sm text-zinc-500">No transactions found.</div>
      ) : (
        <div className="glass-card overflow-hidden animate-slide-up">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5 text-left text-xs uppercase tracking-wider text-zinc-500">
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Description</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 font-medium">Type</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {data.content.map((txn) => {
                  const isCredit = (txn.txnType || '').toUpperCase() === 'CREDIT';
                  return (
                    <tr key={txn.id} className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors">
                      <td className="px-5 py-3.5 text-zinc-400 whitespace-nowrap">{formatDateTime(txn.createdAt)}</td>
                      <td className="px-5 py-3.5">
                        <div className="text-zinc-200 font-medium">{txn.merchant || txn.payeeName || 'Transaction'}</div>
                        {txn.remarks && <div className="text-xs text-zinc-500">{txn.remarks}</div>}
                      </td>
                      <td className="px-5 py-3.5 text-zinc-400">{txn.category || '—'}</td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                          isCredit ? 'text-accent-emerald bg-accent-emerald/10 border-accent-emerald/20' : 'text-accent-rose bg-accent-rose/10 border-accent-rose/20'
                        }`}>
                          {isCredit ? <ArrowDownRight size={11} /> : <ArrowUpRight size={11} />}
                          {txn.txnType}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`text-[11px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full border ${statusStyles[txn.status] || 'text-zinc-400 bg-white/5 border-white/10'}`}>
                          {txn.status}
                        </span>
                      </td>
                      <td className={`px-5 py-3.5 text-right font-semibold ${isCredit ? 'text-accent-emerald' : 'text-accent-rose'}`}>
                        {isCredit ? '+' : '-'}{formatCurrency(txn.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between px-5 py-4 border-t border-white/5 text-sm">
            <span className="text-zinc-500">
              Page {(data.page ?? 0) + 1} of {totalPages || 1} · {data.totalElements ?? 0} total
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(p - 1, 0))}
                disabled={page === 0}
                className="btn-secondary px-3 py-2 disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => setPage((p) => (data.last ? p : p + 1))}
                disabled={data.last}
                className="btn-secondary px-3 py-2 disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
