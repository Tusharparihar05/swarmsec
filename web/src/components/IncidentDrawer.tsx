import {
  Brain,
  CheckCircle2,
  Copy,
  Download,
  Network,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  ThumbsDown,
  ThumbsUp,
  X,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import type { IncidentRecord } from '../types/swarmsec';
import { formatLatency } from '../engine/swarmsecEngine';
import { ScenarioChip, SeverityBadge, StatusPill } from './ui';

export function IncidentDrawer({
  incident,
  onClose,
  onFeedback,
}: {
  incident: IncidentRecord | null;
  onClose: () => void;
  onFeedback?: (inc: IncidentRecord, rating: 'approved' | 'rejected') => void;
}) {
  const [copied, setCopied] = useState(false);

  if (!incident) return null;

  const copyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(incident, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(incident, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${incident.id.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const stages = [
    { label: 'Suricata', ms: incident.stage_latencies_ms.suricata, color: 'bg-cyan-400' },
    { label: 'Detection', ms: incident.stage_latencies_ms.detection, color: 'bg-sky-400' },
    { label: 'Graph', ms: incident.stage_latencies_ms.context, color: 'bg-indigo-400' },
    { label: 'Remediation', ms: incident.stage_latencies_ms.remediation, color: 'bg-amber-400' },
    { label: 'Sandbox', ms: incident.stage_latencies_ms.sandbox, color: 'bg-emerald-400' },
    { label: 'Deploy', ms: incident.stage_latencies_ms.deployment, color: 'bg-teal-400' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs" onClick={onClose}>
      <div
        className="animate-drawer flex h-full w-full max-w-xl flex-col border-l border-slate-700/70 shadow-2xl"
        style={{ backgroundColor: 'var(--surface)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-cyan-400">{incident.id}</span>
              <SeverityBadge severity={incident.severity} />
              <StatusPill
                status={incident.sandbox_status === 'pass' ? 'pass' : 'fail'}
                label={incident.type === 'auto_remediated' ? 'AUTO-REMEDIATED' : 'ESCALATED'}
              />
            </div>
            <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-lg font-bold text-white">
              {incident.signature}
            </h2>
            <p className="mt-0.5 font-mono text-[11px] text-slate-400">
              {new Date(incident.logged_at).toLocaleString()} · SID {incident.sid} · {incident.proto}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-700/80 p-1.5 text-slate-400 transition hover:border-slate-500 hover:text-white"
            aria-label="Close drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Context Summary */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-slate-900/45 p-4 text-xs">
            <div>
              <div className="font-mono text-[10px] uppercase text-slate-500">Scenario</div>
              <div className="mt-1">
                <ScenarioChip scenario={incident.scenario} />
              </div>
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase text-slate-500">Response Time</div>
              <div className="mt-1 font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                {formatLatency(incident.total_latency_ms)}
              </div>
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase text-slate-500">Source → Dest</div>
              <div className="mt-1 font-mono text-slate-200">
                {incident.src_container} ({incident.src_ip}) → {incident.dest_container}
              </div>
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase text-slate-500">Plan Source / Mode</div>
              <div className="mt-1 flex items-center gap-1.5 font-mono text-slate-200">
                <span className="uppercase">{incident.remediation_source}</span>
                <span className="text-slate-600">·</span>
                <StatusPill status={incident.deploy_mode} />
              </div>
            </div>
          </div>

          {/* Company Memory & Feedback Learning */}
          <div className="rounded-xl border border-violet-500/25 bg-violet-500/[0.05] p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-violet-300">
                <Brain className="h-3.5 w-3.5" />
                AI Engine &amp; Company Memory
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                {incident.llm_provider_used ?? 'Local Deterministic Engine'}
              </span>
            </div>
            {incident.memory_matches && incident.memory_matches.length > 0 ? (
              <ul className="mb-3 space-y-1 text-[11px] text-slate-300">
                {incident.memory_matches.map((m) => (
                  <li key={m.id}>
                    • <strong className="text-white">{m.title}</strong> ({m.category})
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mb-3 text-[11px] text-slate-400">
                Baseline policy applied. Give feedback below to teach SwarmSec for future incidents.
              </p>
            )}
            {onFeedback && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => onFeedback(incident, 'approved')}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    incident.feedback === 'approved'
                      ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                      : 'border-slate-700 bg-black/35 text-slate-300 hover:border-emerald-500/50 hover:text-emerald-300'
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  {incident.feedback === 'approved' ? 'Learned (Approved)' : 'Approve & Teach AI'}
                </button>
                <button
                  onClick={() => onFeedback(incident, 'rejected')}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    incident.feedback === 'rejected'
                      ? 'border-rose-500 bg-rose-500/20 text-rose-300'
                      : 'border-slate-700 bg-black/35 text-slate-300 hover:border-rose-500/50 hover:text-rose-300'
                  }`}
                >
                  <ThumbsDown className="h-3.5 w-3.5" />
                  {incident.feedback === 'rejected' ? 'Flagged' : 'Needs Improvement'}
                </button>
              </div>
            )}
          </div>

          {/* LLM Reasoning */}
          {incident.llm_verdict && (
            <div className="rounded-xl border border-violet-500/30 bg-violet-500/[0.06] p-4">
              <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-violet-300">
                Layer 2 · LLM Verdict
              </div>
              <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-violet-100">
                {incident.llm_verdict}
              </pre>
            </div>
          )}

          {/* Blast Radius */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
            <div className="mb-2 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              <Network className="h-3.5 w-3.5" />
              Neo4j Blast Radius
            </div>
            {incident.blast_radius.length > 0 ? (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {incident.blast_radius.map((node) => (
                    <span
                      key={node}
                      className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-xs text-amber-200"
                    >
                      {node}
                    </span>
                  ))}
                </div>
                <div className="space-y-1 pt-1 font-mono text-[11px] text-slate-400">
                  {incident.attack_paths.map((p, idx) => (
                    <div key={idx}>Path {idx + 1}: {p.join(' → ')}</div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400">No downstream reachable containers (leaf node).</p>
            )}
          </div>

          {/* Sandbox Verification */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-200">
                {incident.sandbox_status === 'pass' ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
                )}
                Sandbox Verification (3 Gates)
              </span>
              <StatusPill status={incident.sandbox_status} />
            </div>
            <p className="mb-3 text-xs text-slate-400">{incident.sandbox_reason}</p>
            <div className="space-y-2">
              {incident.sandbox_results.map((r, i) => (
                <div
                  key={i}
                  className={`rounded-lg border p-2.5 font-mono text-[11px] ${
                    r.passed
                      ? 'border-emerald-500/25 bg-emerald-500/[0.04]'
                      : 'border-rose-500/35 bg-rose-500/[0.06]'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {r.passed ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    ) : (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                    )}
                    <div className="min-w-0 flex-1 break-all text-slate-100">{r.command}</div>
                  </div>
                  <div className="mt-1 pl-5 text-[10px] text-slate-400">{r.output}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Deployment Log */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
            <div className="mb-2 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-200">
              <Terminal className="h-3.5 w-3.5 text-cyan-400" />
              Deployment Results
            </div>
            {incident.escalation_note ? (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                {incident.escalation_note}
              </div>
            ) : (
              <div className="space-y-2">
                {incident.deploy_results.map((d, idx) => (
                  <div key={idx} className="rounded-lg border border-slate-800 bg-black/35 p-2.5 font-mono text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-slate-100">{d.command}</span>
                      <StatusPill status={d.action === 'failed' ? 'fail' : d.action} />
                    </div>
                    <div className="mt-1 text-[10px] text-slate-400">{d.output}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Latency Breakdown */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-200">
                Stage Latency Breakdown
              </span>
              <span className="font-mono text-xs text-cyan-300 tabular-nums">
                Total {formatLatency(incident.total_latency_ms)}
              </span>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-800">
              {stages.map((s) => (
                <div
                  key={s.label}
                  className={`${s.color} h-full`}
                  style={{ width: `${Math.max((s.ms / incident.total_latency_ms) * 100, 2)}%` }}
                  title={`${s.label}: ${formatLatency(s.ms)}`}
                />
              ))}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-[10px]">
              {stages.map((s) => (
                <div key={s.label} className="flex items-center justify-between rounded bg-black/30 px-2 py-1">
                  <span className="inline-flex items-center gap-1.5 text-slate-400">
                    <span className={`h-2 w-2 rounded-full ${s.color}`} />
                    {s.label}
                  </span>
                  <span className="text-slate-200 tabular-nums">{formatLatency(s.ms)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-800 px-6 py-3" style={{ backgroundColor: 'var(--surface-muted)' }}>
          <button
            onClick={copyJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-500/50 hover:text-white"
          >
            <Copy className="h-3.5 w-3.5" />
            {copied ? 'Copied JSON!' : 'Copy JSON'}
          </button>
          <button
            onClick={downloadJson}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400"
          >
            <Download className="h-3.5 w-3.5" />
            Export Incident Report
          </button>
        </div>
      </div>
    </div>
  );
}
