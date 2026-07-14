import { useEffect, useState, useRef } from 'react';
import { Menu, Bell, LogOut, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { notificationService } from '../../services/notificationService';

export default function Topbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    notificationService.unreadCount().then((d) => setUnread(d.unread)).catch(() => {});
  }, []);

  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-4 px-4 lg:px-8 py-4 bg-base-950/80 backdrop-blur-xl border-b border-white/5">
      <button className="lg:hidden text-zinc-300" onClick={onMenuClick}>
        <Menu size={22} />
      </button>

      <div className="flex-1" />

      <button
        className="relative p-2 rounded-xl hover:bg-white/5 text-zinc-300"
        onClick={() => navigate('/notifications')}
      >
        <Bell size={20} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-accent-rose text-[10px] font-bold flex items-center justify-center text-white">
            {unread}
          </span>
        )}
      </button>

      <div className="relative" ref={menuRef}>
        <button
          className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-white/5"
          onClick={() => setMenuOpen((o) => !o)}
        >
          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-accent-purple to-accent-cyan flex items-center justify-center text-xs font-bold text-white">
            {user?.fullName?.charAt(0) ?? 'U'}
          </div>
          <span className="hidden sm:block text-sm text-zinc-200">{user?.fullName}</span>
          <ChevronDown size={14} className="text-zinc-500" />
        </button>

        {menuOpen && (
          <div className="absolute right-0 mt-2 w-48 glass-card p-1.5 animate-scale-in">
            <button
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-zinc-300 hover:bg-white/5"
              onClick={() => { setMenuOpen(false); navigate('/profile'); }}
            >
              Profile Settings
            </button>
            <button
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-accent-rose hover:bg-white/5"
              onClick={handleLogout}
            >
              <LogOut size={16} /> Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
