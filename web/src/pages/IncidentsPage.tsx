import { useMemo, useState } from 'react';
import { Download, RotateCcw, Search } from 'lucide-react';
import type { IncidentRecord } from '../types/swarmsec';
import { formatLatency, formatRelativeTime } from '../engine/swarmsecEngine';
import { KpiCard, ScenarioChip, SectionHeader, SeverityBadge, StatusPill } from '../components/ui';
import { PageGuide } from '../components/PageGuide';
import { Activity, AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';

export function IncidentsPage({
  incidents,
  onSelectIncident,
  onResetLab,
}: {
  incidents: IncidentRecord[];
  onSelectIncident: (inc: IncidentRecord) => void;
  onResetLab: () => void;
}) {
  const [query, setQuery] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState<'all' | 'auto_remediated' | 'escalated'>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'critical' | 'high' | 'medium' | 'low'>('all');

  const filtered = useMemo(() => {
    return incidents.filter((inc) => {
      if (outcomeFilter !== 'all' && inc.type !== outcomeFilter) return false;
      if (severityFilter !== 'all' && inc.severity !== severityFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          inc.id.toLowerCase().includes(q) ||
          inc.signature.toLowerCase().includes(q) ||
          inc.src_container.toLowerCase().includes(q) ||
          inc.src_ip.includes(q) ||
          (inc.scenario ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [incidents, outcomeFilter, severityFilter, query]);

  const exportCsv = () => {
    const header = ['id', 'logged_at', 'type', 'scenario', 'src_container', 'src_ip', 'severity', 'sandbox_status', 'total_latency_ms', 'signature'];
    const rows = filtered.map((i) =>
      [
        i.id,
        i.logged_at,
        i.type,
        i.scenario ?? 'unknown',
        i.src_container,
        i.src_ip,
        i.severity,
        i.sandbox_status,
        i.total_latency_ms,
        `"${i.signature.replaceAll('"', '""')}"`,
      ].join(','),
    );
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'swarmsec-incidents.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'swarmsec-incidents.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const autoCount = incidents.filter((i) => i.type === 'auto_remediated').length;
  const escCount = incidents.filter((i) => i.type === 'escalated').length;
  const liveCount = incidents.filter((i) => i.is_live_run).length;

  return (
    <div className="animate-enter space-y-6">
      <SectionHeader
        eyebrow="MongoDB Audit Trail"
        title="Incidents & Forensic Log"
        description="Every autonomous decision, sandbox gate result, and remediation command is stamped with UTC timestamps and queryable here."
        actions={
          <>
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/45 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
            <button
              onClick={exportJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/45 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" /> JSON
            </button>
            <button
              onClick={onResetLab}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-rose-500/50 hover:text-rose-200"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </>
        }
      />

      <PageGuide
        title="Incidents & Audit"
        summary="Searchable forensic record of every autonomous detection, blast-radius query, sandbox verdict, and action."
        steps={[
          'Filter by outcome (Auto-Remediated vs Escalated) or severity, or search by IP, container, signature, or ID.',
          'Click any row to open the full forensic trace drawer with stage latencies, LLM reasoning, and command logs.',
          'Export filtered incidents as CSV or JSON for compliance reviews, post-mortems, or SIEM ingestion.',
        ]}
        whyItMatters="Regulated companies require complete auditability for every automated action. Every SwarmSec decision is timestamped in UTC and fully reversible."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Total Logged" value={incidents.length} sub="Filtered view below" icon={<Activity className="h-4 w-4" />} accent="cyan" />
        <KpiCard label="Auto-Remediated" value={autoCount} sub="Passed all 3 sandbox gates" icon={<CheckCircle2 className="h-4 w-4" />} accent="emerald" />
        <KpiCard label="Escalated" value={escCount} sub="Blocked before execution" icon={<AlertTriangle className="h-4 w-4" />} accent="rose" />
        <KpiCard label="Live Session Runs" value={liveCount} sub="Fired in this browser" icon={<ShieldCheck className="h-4 w-4" />} accent="amber" />
      </div>

      {/* Filters */}
      <div className="panel flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by ID, signature, container, IP, or scenario..."
            className="w-full rounded-lg border border-slate-700/80 bg-black/45 py-2 pl-9 pr-3 text-xs text-white outline-none transition focus:border-cyan-400"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value as typeof outcomeFilter)}
            className="rounded-lg border border-slate-700 bg-black/50 px-2.5 py-2 text-xs text-slate-200 outline-none focus:border-cyan-400"
          >
            <option value="all">All outcomes</option>
            <option value="auto_remediated">Auto-Remediated</option>
            <option value="escalated">Escalated</option>
          </select>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as typeof severityFilter)}
            className="rounded-lg border border-slate-700 bg-black/50 px-2.5 py-2 text-xs text-slate-200 outline-none focus:border-cyan-400"
          >
            <option value="all">All severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="panel overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-black/30 font-mono text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Incident</th>
                <th className="px-3 py-3">Signature</th>
                <th className="px-3 py-3">Scenario</th>
                <th className="px-3 py-3">Path</th>
                <th className="px-3 py-3">Severity</th>
                <th className="px-3 py-3">Sandbox</th>
                <th className="px-3 py-3 text-right">Time</th>
                <th className="px-4 py-3 text-right">Logged</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.map((inc) => (
                <tr
                  key={inc.id}
                  onClick={() => onSelectIncident(inc)}
                  className="cursor-pointer transition hover:bg-cyan-500/[0.04]"
                >
                  <td className="px-4 py-3 font-mono font-semibold text-cyan-300 whitespace-nowrap">
                    {inc.id}
                    {inc.is_live_run && (
                      <span className="ml-1 rounded bg-cyan-500/20 px-1 py-0.5 text-[9px] text-cyan-200">
                        LIVE
                      </span>
                    )}
                  </td>
                  <td className="max-w-[185px] truncate px-3 py-3 font-medium text-white">
                    {inc.signature}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <ScenarioChip scenario={inc.scenario} />
                  </td>
                  <td className="px-3 py-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                    {inc.src_container}→{inc.blast_radius.length ? inc.blast_radius.join(',') : '∅'}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <SeverityBadge severity={inc.severity} />
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <StatusPill
                      status={inc.sandbox_status}
                      label={inc.type === 'auto_remediated' ? 'PASSED' : 'BLOCKED'}
                    />
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-slate-200 tabular-nums whitespace-nowrap">
                    {formatLatency(inc.total_latency_ms)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[11px] text-slate-500 whitespace-nowrap">
                    {formatRelativeTime(inc.logged_at)}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-slate-500">
                    No matching incidents found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
