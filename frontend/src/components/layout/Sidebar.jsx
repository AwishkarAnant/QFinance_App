import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, ArrowLeftRight, Users, History, PiggyBank,
  CreditCard, Landmark, UserCircle, Bell, ShieldCheck, Wallet, Activity,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transfer', label: 'Fund Transfer', icon: ArrowLeftRight },
  { to: '/beneficiaries', label: 'Beneficiaries', icon: Users },
  { to: '/transactions', label: 'Transactions', icon: History },
  { to: '/wealth', label: 'Wealth (FD/RD)', icon: PiggyBank },
  { to: '/cards', label: 'Credit Cards', icon: CreditCard },
  { to: '/loans', label: 'Loans', icon: Landmark },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'Profile', icon: UserCircle },
  { to: '/performance-lab', label: 'Performance Lab', icon: Activity },
];

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();

  return (
    <>
      {open && <div className="fixed inset-0 bg-black/60 z-30 lg:hidden" onClick={onClose} />}
      <aside
        className={`fixed lg:static z-40 top-0 left-0 h-full w-64 bg-base-900 border-r border-white/5 flex flex-col transition-transform duration-300 ${
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex items-center gap-2 px-6 py-6">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-accent-emerald to-accent-cyan flex items-center justify-center">
            <Wallet size={18} className="text-base-950" />
          </div>
          <span className="text-lg font-bold tracking-tight text-white">Hot Food Bank</span>
        </div>

        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-accent-emerald/10 text-accent-emerald border border-accent-emerald/20'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}

          {(user?.role === 'ADMIN' || user?.role === 'SUPPORT') && (
            <NavLink
              to="/admin"
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-accent-purple/10 text-accent-purple border border-accent-purple/20'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
                }`
              }
            >
              <ShieldCheck size={18} />
              Admin Panel
            </NavLink>
          )}
        </nav>

        <div className="p-4 text-xs text-zinc-600 border-t border-white/5">
          © {new Date().getFullYear()} Hot Food Net Banking
        </div>
      </aside>
    </>
  );
}
