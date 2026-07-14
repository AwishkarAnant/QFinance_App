import { useEffect, useState } from 'react';
import {
  Bell, CheckCheck, AlertCircle, Info, AlertTriangle, ShieldAlert, ChevronLeft, ChevronRight,
} from 'lucide-react';
import { notificationService } from '../../services/notificationService';
import Spinner from '../../components/common/Spinner';
import { formatDateTime } from '../../utils/format';

const TYPE_ICON = {
  INFO: { icon: Info, accent: 'text-accent-cyan bg-accent-cyan/10' },
  WARNING: { icon: AlertTriangle, accent: 'text-accent-amber bg-accent-amber/10' },
  ALERT: { icon: ShieldAlert, accent: 'text-accent-rose bg-accent-rose/10' },
  SUCCESS: { icon: CheckCheck, accent: 'text-accent-emerald bg-accent-emerald/10' },
};

function iconFor(type) {
  return TYPE_ICON[(type || '').toUpperCase()] || { icon: Bell, accent: 'text-accent-purple bg-accent-purple/10' };
}

export default function NotificationsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [unreadCount, setUnreadCount] = useState(0);
  const [markingAll, setMarkingAll] = useState(false);

  const load = () => {
    setLoading(true);
    setError('');
    notificationService
      .list({ page, size })
      .then((res) => setData(res))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load notifications'))
      .finally(() => setLoading(false));
  };

  const loadUnread = () => {
    notificationService
      .unreadCount()
      .then((res) => setUnreadCount(res?.unread ?? 0))
      .catch(() => {});
  };

  useEffect(() => {
    load();
    loadUnread();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleMarkRead = async (n) => {
    if (n.read) return;
    setData((d) => ({ ...d, content: d.content.map((x) => (x.id === n.id ? { ...x, read: true } : x)) }));
    setUnreadCount((c) => Math.max(c - 1, 0));
    try {
      await notificationService.markRead(n.id);
    } catch {
      // revert on failure
      setData((d) => ({ ...d, content: d.content.map((x) => (x.id === n.id ? { ...x, read: false } : x)) }));
      setUnreadCount((c) => c + 1);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    const prev = data;
    setData((d) => ({ ...d, content: d.content.map((x) => ({ ...x, read: true })) }));
    setUnreadCount(0);
    try {
      await notificationService.markAllRead();
    } catch {
      setData(prev);
      loadUnread();
    } finally {
      setMarkingAll(false);
    }
  };

  const totalPages = data?.totalPages ?? 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Bell size={22} className="text-accent-emerald" />
            Notifications
            {unreadCount > 0 && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-accent-rose/15 text-accent-rose">
                {unreadCount} new
              </span>
            )}
          </h1>
          <p className="text-sm text-zinc-500 mt-1">Stay on top of account activity and alerts.</p>
        </div>
        <button
          onClick={handleMarkAllRead}
          disabled={markingAll || unreadCount === 0}
          className="btn-secondary disabled:opacity-40"
        >
          <CheckCheck size={16} />
          Mark all as read
        </button>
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
        <div className="glass-card p-16 text-center text-sm text-zinc-500">You're all caught up — no notifications.</div>
      ) : (
        <div className="glass-card divide-y divide-white/5 overflow-hidden animate-slide-up">
          {data.content.map((n) => {
            const { icon: Icon, accent } = iconFor(n.type);
            return (
              <button
                key={n.id}
                onClick={() => handleMarkRead(n)}
                className={`w-full flex items-start gap-4 px-5 py-4 text-left transition-colors hover:bg-white/5 ${
                  !n.read ? 'bg-white/[0.03]' : ''
                }`}
              >
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${accent}`}>
                  <Icon size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`text-sm truncate ${!n.read ? 'text-white font-semibold' : 'text-zinc-300 font-medium'}`}>
                      {n.title}
                    </span>
                    {!n.read && <span className="h-1.5 w-1.5 rounded-full bg-accent-emerald shrink-0" />}
                  </div>
                  <p className="text-sm text-zinc-500 mt-0.5">{n.message}</p>
                  <p className="text-xs text-zinc-600 mt-1">{formatDateTime(n.createdAt)}</p>
                </div>
              </button>
            );
          })}

          <div className="flex items-center justify-between px-5 py-4">
            <span className="text-xs text-zinc-500">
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
