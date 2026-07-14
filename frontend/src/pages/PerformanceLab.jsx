import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity, Zap, Cpu, MemoryStick, Database, GitBranch, AlertTriangle,
  Globe, PlayCircle, StopCircle, CheckCircle2, XCircle, Radio,
} from 'lucide-react';
import {
  simulationService, LATENCY_VARIANTS, ERROR_TYPES, EXTERNAL_SERVICES, DB_COMPLEXITIES,
} from '../services/simulationService';
import Spinner from '../components/common/Spinner';

const MAX_FEED = 30;

function nowLabel() {
  return new Date().toLocaleTimeString('en-IN', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export default function PerformanceLab() {
  const [feed, setFeed] = useState([]);
  const [pending, setPending] = useState({});
  const [autoTraffic, setAutoTraffic] = useState(false);
  const [cpuDuration, setCpuDuration] = useState(2000);
  const [memSize, setMemSize] = useState(50);
  const [memHold, setMemHold] = useState(5000);
  const [threadCount, setThreadCount] = useState(20);
  const [threadDuration, setThreadDuration] = useState(3000);

  const timerRef = useRef(null);

  const pushResult = useCallback((entry) => {
    setFeed((prev) => [entry, ...prev].slice(0, MAX_FEED));
  }, []);

  const run = useCallback(async (key, label, endpointLabel, fn) => {
    setPending((p) => ({ ...p, [key]: true }));
    const start = performance.now();
    const ts = nowLabel();
    try {
      await fn();
      const duration = performance.now() - start;
      pushResult({
        id: `${Date.now()}-${Math.random()}`,
        ts,
        label,
        endpoint: endpointLabel,
        status: 200,
        duration,
        success: true,
      });
    } catch (err) {
      const duration = performance.now() - start;
      pushResult({
        id: `${Date.now()}-${Math.random()}`,
        ts,
        label,
        endpoint: endpointLabel,
        status: err.response?.status ?? (err.code === 'ECONNABORTED' ? 'timeout' : 'network'),
        duration,
        success: false,
      });
    } finally {
      setPending((p) => ({ ...p, [key]: false }));
    }
  }, [pushResult]);

  // ---- Random traffic generator ----
  const fireRandom = useCallback(() => {
    const actions = [
      () => run('auto', 'Latency', `/simulate/latency/${LATENCY_VARIANTS[Math.floor(Math.random() * LATENCY_VARIANTS.length)]}`,
        () => simulationService.latency(LATENCY_VARIANTS[Math.floor(Math.random() * LATENCY_VARIANTS.length)])),
      () => run('auto', 'CPU', '/simulate/cpu', () => simulationService.cpu(500 + Math.floor(Math.random() * 2500))),
      () => run('auto', 'Memory', '/simulate/memory', () => simulationService.memory(10 + Math.floor(Math.random() * 80), 1000 + Math.floor(Math.random() * 3000))),
      () => run('auto', 'Database', '/simulate/db', () => simulationService.db(DB_COMPLEXITIES[Math.floor(Math.random() * DB_COMPLEXITIES.length)])),
      () => run('auto', 'Threads', '/simulate/thread', () => simulationService.thread(5 + Math.floor(Math.random() * 30), 500 + Math.floor(Math.random() * 2500))),
      () => run('auto', 'External', `/simulate/external/*`, () => simulationService.external(EXTERNAL_SERVICES[Math.floor(Math.random() * EXTERNAL_SERVICES.length)])),
      () => run('auto', 'Error', `/simulate/error/*`, () => simulationService.error(ERROR_TYPES[Math.floor(Math.random() * ERROR_TYPES.length)])),
    ];
    actions[Math.floor(Math.random() * actions.length)]();
  }, [run]);

  useEffect(() => {
    if (!autoTraffic) {
      if (timerRef.current) clearTimeout(timerRef.current);
      return;
    }
    const schedule = () => {
      const jitter = 1000 + Math.random() * 3000;
      timerRef.current = setTimeout(() => {
        fireRandom();
        schedule();
      }, jitter);
    };
    schedule();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [autoTraffic, fireRandom]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Activity className="text-accent-emerald" size={26} />
            Performance Lab
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Trigger backend load &amp; error scenarios to feed APM / RUM dashboards.
          </p>
        </div>

        <button
          onClick={() => setAutoTraffic((v) => !v)}
          className={`inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 font-semibold transition-all hover:-translate-y-0.5 active:translate-y-0 ${
            autoTraffic
              ? 'bg-accent-rose text-white hover:shadow-[0_0_40px_-10px_rgba(251,88,120,0.45)]'
              : 'bg-accent-emerald text-base-950 hover:shadow-glow'
          }`}
        >
          {autoTraffic ? <StopCircle size={18} /> : <PlayCircle size={18} />}
          {autoTraffic ? 'Stop Auto Traffic' : 'Start Auto Traffic'}
          {autoTraffic && <Radio size={14} className="animate-pulse" />}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {/* Latency */}
        <div className="glass-card p-5 animate-slide-up">
          <CardHeader icon={Zap} accent="cyan" title="Latency" desc="Simulate response-time variance" />
          <div className="flex flex-wrap gap-2 mt-4">
            {LATENCY_VARIANTS.map((v) => (
              <ActionButton
                key={v}
                label={v}
                loading={pending[`latency-${v}`]}
                onClick={() => run(`latency-${v}`, 'Latency', `/simulate/latency/${v}`, () => simulationService.latency(v))}
              />
            ))}
          </div>
        </div>

        {/* CPU */}
        <div className="glass-card p-5 animate-slide-up">
          <CardHeader icon={Cpu} accent="amber" title="CPU Load" desc="Burn CPU cycles on the server" />
          <SliderRow label="Duration (ms)" value={cpuDuration} min={200} max={10000} step={100} onChange={setCpuDuration} />
          <ActionButton
            full
            label={`Run CPU load (${cpuDuration}ms)`}
            loading={pending.cpu}
            onClick={() => run('cpu', 'CPU', '/simulate/cpu', () => simulationService.cpu(cpuDuration))}
          />
        </div>

        {/* Memory */}
        <div className="glass-card p-5 animate-slide-up">
          <CardHeader icon={MemoryStick} accent="purple" title="Memory" desc="Allocate and hold memory server-side" />
          <SliderRow label="Size (MB)" value={memSize} min={1} max={200} step={1} onChange={setMemSize} />
          <SliderRow label="Hold (ms)" value={memHold} min={500} max={15000} step={500} onChange={setMemHold} />
          <ActionButton
            full
            label={`Allocate ${memSize}MB`}
            loading={pending.memory}
            onClick={() => run('memory', 'Memory', '/simulate/memory', () => simulationService.memory(memSize, memHold))}
          />
        </div>

        {/* Database */}
        <div className="glass-card p-5 animate-slide-up">
          <CardHeader icon={Database} accent="emerald" title="Database" desc="Run light or heavy DB queries" />
          <div className="flex flex-wrap gap-2 mt-4">
            {DB_COMPLEXITIES.map((c) => (
              <ActionButton
                key={c}
                label={c}
                loading={pending[`db-${c}`]}
                onClick={() => run(`db-${c}`, 'Database', `/simulate/db?complexity=${c}`, () => simulationService.db(c))}
              />
            ))}
          </div>
        </div>

        {/* Threads */}
        <div className="glass-card p-5 animate-slide-up">
          <CardHeader icon={GitBranch} accent="cyan" title="Threads" desc="Spin up concurrent worker threads" />
          <SliderRow label="Thread count" value={threadCount} min={1} max={100} step={1} onChange={setThreadCount} />
          <SliderRow label="Duration (ms)" value={threadDuration} min={200} max={10000} step={100} onChange={setThreadDuration} />
          <ActionButton
            full
            label={`Spawn ${threadCount} threads`}
            loading={pending.thread}
            onClick={() => run('thread', 'Threads', '/simulate/thread', () => simulationService.thread(threadCount, threadDuration))}
          />
        </div>

        {/* External services */}
        <div className="glass-card p-5 animate-slide-up">
          <CardHeader icon={Globe} accent="cyan" title="External Services" desc="Simulate 3rd-party dependency calls" />
          <div className="flex flex-wrap gap-2 mt-4">
            {EXTERNAL_SERVICES.map((svc) => (
              <ActionButton
                key={svc}
                label={svc}
                loading={pending[`ext-${svc}`]}
                onClick={() => run(`ext-${svc}`, 'External', `/simulate/external/${svc}`, () => simulationService.external(svc))}
              />
            ))}
          </div>
        </div>

        {/* Errors */}
        <div className="glass-card p-5 animate-slide-up md:col-span-2 xl:col-span-3">
          <CardHeader icon={AlertTriangle} accent="rose" title="Errors" desc="Deliberately trigger failure responses — expected to fail" />
          <div className="flex flex-wrap gap-2 mt-4">
            {ERROR_TYPES.map((t) => (
              <ActionButton
                key={t}
                label={t}
                accent="rose"
                loading={pending[`err-${t}`]}
                onClick={() => run(`err-${t}`, 'Error', `/simulate/error/${t}`, () => simulationService.error(t))}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Live feed */}
      <div className="glass-card p-5 animate-slide-up">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
            <Radio size={16} className={autoTraffic ? 'text-accent-emerald animate-pulse' : 'text-zinc-600'} />
            Live Result Feed
          </h2>
          <span className="text-xs text-zinc-600">{feed.length} recent</span>
        </div>

        {feed.length === 0 ? (
          <div className="text-sm text-zinc-500 py-8 text-center">
            No requests fired yet. Trigger a simulation above to see results here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-zinc-500 border-b border-white/5">
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2 pr-4">Category</th>
                  <th className="py-2 pr-4">Endpoint</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Duration</th>
                  <th className="py-2 pr-4">Result</th>
                </tr>
              </thead>
              <tbody>
                {feed.map((r) => (
                  <tr key={r.id} className="border-b border-white/5 last:border-0">
                    <td className="py-2 pr-4 text-zinc-500 font-mono text-xs">{r.ts}</td>
                    <td className="py-2 pr-4 text-zinc-300">{r.label}</td>
                    <td className="py-2 pr-4 text-zinc-500 font-mono text-xs">{r.endpoint}</td>
                    <td className="py-2 pr-4 text-zinc-300">{r.status}</td>
                    <td className="py-2 pr-4 text-zinc-300">{r.duration.toFixed(0)} ms</td>
                    <td className="py-2 pr-4">
                      {r.success ? (
                        <span className="inline-flex items-center gap-1 text-accent-emerald text-xs font-medium">
                          <CheckCircle2 size={14} /> Success
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-accent-rose text-xs font-medium">
                          <XCircle size={14} /> Failed
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function CardHeader({ icon: Icon, accent, title, desc }) {
  const accentMap = {
    emerald: 'text-accent-emerald bg-accent-emerald/10',
    cyan: 'text-accent-cyan bg-accent-cyan/10',
    purple: 'text-accent-purple bg-accent-purple/10',
    amber: 'text-accent-amber bg-accent-amber/10',
    rose: 'text-accent-rose bg-accent-rose/10',
  };
  return (
    <div className="flex items-center gap-3">
      <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${accentMap[accent]}`}>
        <Icon size={18} />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        <p className="text-xs text-zinc-500">{desc}</p>
      </div>
    </div>
  );
}

function ActionButton({ label, onClick, loading, full = false, accent = 'default' }) {
  const base = 'inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed';
  const style = accent === 'rose'
    ? 'bg-accent-rose/10 text-accent-rose border border-accent-rose/20 hover:bg-accent-rose/20'
    : 'bg-base-800 border border-white/10 text-zinc-200 hover:bg-base-700 hover:-translate-y-0.5 active:translate-y-0';
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className={`${base} ${style} ${full ? 'w-full mt-3' : ''}`}
    >
      {loading && <Spinner size={12} />}
      {label}
    </button>
  );
}

function SliderRow({ label, value, min, max, step, onChange }) {
  return (
    <div className="mt-3">
      <div className="flex items-center justify-between mb-1">
        <span className="label-text mb-0">{label}</span>
        <span className="text-xs text-zinc-400 font-mono">{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-accent-emerald h-1.5 rounded-full bg-base-700 cursor-pointer"
      />
    </div>
  );
}
