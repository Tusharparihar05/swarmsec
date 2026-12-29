import type { ReactNode } from 'react';
import type { ScenarioId, Severity } from '../types/swarmsec';

export function SeverityBadge({ severity }: { severity: Severity }) {
  const styles: Record<Severity, string> = {
    critical: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    high: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    medium: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
    low: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${styles[severity]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          severity === 'critical'
            ? 'bg-rose-400'
            : severity === 'high'
              ? 'bg-amber-400'
              : severity === 'medium'
                ? 'bg-cyan-400'
                : 'bg-emerald-400'
        }`}
      />
      {severity}
    </span>
  );
}

export function StatusPill({
  status,
  label,
}: {
  status: 'pass' | 'fail' | 'active' | 'approved' | 'executed' | 'skipped' | 'monitor' | 'enforce';
  label?: string;
}) {
  const map: Record<string, { cls: string; text: string }> = {
    pass: { cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35', text: 'PASSED' },
    fail: { cls: 'bg-rose-500/15 text-rose-300 border-rose-500/35', text: 'ESCALATED' },
    active: { cls: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35', text: 'ACTIVE' },
    approved: { cls: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30', text: 'APPROVED' },
    executed: { cls: 'bg-cyan-500/12 text-cyan-300 border-cyan-500/30', text: 'EXECUTED' },
    skipped: { cls: 'bg-amber-500/12 text-amber-300 border-amber-500/30', text: 'SKIPPED' },
    monitor: { cls: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30', text: 'MONITOR' },
    enforce: { cls: 'bg-rose-500/15 text-rose-300 border-rose-500/35', text: 'ENFORCE' },
  };
  const cfg = map[status];
  return (
    <span
      className={`inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ${cfg.cls}`}
    >
      {label ?? cfg.text}
    </span>
  );
}

export function ScenarioChip({ scenario }: { scenario: ScenarioId | null }) {
  const labelMap: Record<string, { text: string; cls: string }> = {
    port_scan_lateral_movement: {
      text: 'Port Scan',
      cls: 'text-cyan-300 bg-cyan-500/10 border-cyan-500/25',
    },
    api_abuse: {
      text: 'API Abuse',
      cls: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
    },
    routing_spoofing: {
      text: 'ARP Spoof',
      cls: 'text-pink-300 bg-pink-500/10 border-pink-500/25',
    },
    reverse_shell: {
      text: 'Reverse Shell',
      cls: 'text-rose-300 bg-rose-500/10 border-rose-500/25',
    },
  };
  const item = scenario
    ? labelMap[scenario]
    : { text: 'LLM Anomaly', cls: 'text-violet-300 bg-violet-500/10 border-violet-500/25' };
  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px] ${item.cls}`}>
      {item.text}
    </span>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <div className="mb-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-cyan-400">
            {eyebrow}
          </div>
        )}
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-white sm:text-[28px]">
          {title}
        </h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-slate-400">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  sub,
  icon,
  accent = 'cyan',
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: ReactNode;
  accent?: 'cyan' | 'emerald' | 'amber' | 'rose' | 'slate';
}) {
  const accentMap = {
    cyan: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/25',
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
    amber: 'text-amber-400 bg-amber-500/10 border-amber-500/25',
    rose: 'text-rose-400 bg-rose-500/10 border-rose-500/25',
    slate: 'text-slate-300 bg-slate-500/10 border-slate-500/25',
  };
  return (
    <div className="panel panel-hover rounded-xl p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">{label}</span>
        <div className={`rounded-lg border p-1.5 ${accentMap[accent]}`}>{icon}</div>
      </div>
      <div className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-white tabular-nums">
        {value}
      </div>
      {sub && <div className="mt-1 text-xs text-slate-400">{sub}</div>}
    </div>
  );
}
