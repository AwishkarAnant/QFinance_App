export default function StatCard({ label, value, icon: Icon, accent = 'emerald', sub }) {
  const accentMap = {
    emerald: 'text-accent-emerald bg-accent-emerald/10',
    cyan: 'text-accent-cyan bg-accent-cyan/10',
    purple: 'text-accent-purple bg-accent-purple/10',
    amber: 'text-accent-amber bg-accent-amber/10',
    rose: 'text-accent-rose bg-accent-rose/10',
  };

  return (
    <div className="glass-card p-5 flex flex-col gap-3 animate-slide-up">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">{label}</span>
        {Icon && (
          <div className={`h-9 w-9 rounded-xl flex items-center justify-center ${accentMap[accent]}`}>
            <Icon size={16} />
          </div>
        )}
      </div>
      <div className="text-2xl font-bold text-white">{value}</div>
      {sub && <div className="text-xs text-zinc-500">{sub}</div>}
    </div>
  );
}
