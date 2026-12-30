import {
  Activity,
  ArrowRight,
  Clock,
  Flame,
  Network,
  Play,
  Radar,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  AgentStageId,
  AttackPreset,
  DeployMode,
  IncidentRecord,
  PageId,
  StageState,
} from '../types/swarmsec';
import { ATTACK_PRESETS, RECORDED_BASELINE } from '../engine/swarmsecData';
import { formatLatency, formatRelativeTime } from '../engine/swarmsecEngine';
import { PipelineFlow } from '../components/PipelineFlow';
import { PageGuide } from '../components/PageGuide';
import { KpiCard, ScenarioChip, SeverityBadge, StatusPill } from '../components/ui';

export function OverviewPage({
  incidents,
  stages,
  activePacketLabel,
  isRunning,
  deployMode,
  onLaunchPreset,
  onNavigate,
  onSelectIncident,
  onStartTour,
  totalStats,
}: {
  incidents: IncidentRecord[];
  stages: Record<AgentStageId, StageState>;
  activePacketLabel: string | null;
  isRunning: boolean;
  deployMode: DeployMode;
  onLaunchPreset: (preset: AttackPreset) => void;
  onNavigate: (page: PageId) => void;
  onSelectIncident: (inc: IncidentRecord) => void;
  onStartTour: () => void;
  totalStats: {
    detections: number;
    contexts: number;
    remediations: number;
    verified: number;
    incidents: number;
    passed: number;
    failed: number;
    autoRemediated: number;
    escalated: number;
    avgLatencyMs: number;
  };
}) {
  const passRate =
    totalStats.passed + totalStats.failed > 0
      ? ((totalStats.passed / (totalStats.passed + totalStats.failed)) * 100).toFixed(1)
      : '100.0';

  const scenarioAgg = incidents.reduce<Record<string, number>>((acc, inc) => {
    const key = inc.scenario ?? 'unknown_anomaly';
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  const scenarioData = Object.entries(scenarioAgg).map(([key, value]) => ({
    name:
      key === 'port_scan_lateral_movement'
        ? 'Port Scan'
        : key === 'api_abuse'
          ? 'API Abuse'
          : key === 'reverse_shell'
            ? 'Rev Shell'
            : key === 'routing_spoofing'
              ? 'ARP Spoof'
              : 'LLM Anomaly',
    value,
    color:
      key === 'port_scan_lateral_movement'
        ? '#22d3ee'
        : key === 'api_abuse'
          ? '#f59e0b'
          : key === 'reverse_shell'
            ? '#ef4444'
            : key === 'routing_spoofing'
              ? '#f43f5e'
              : '#a78bfa',
  }));

  const sevAgg = incidents.reduce<Record<string, number>>((acc, inc) => {
    acc[inc.severity] = (acc[inc.severity] ?? 0) + 1;
    return acc;
  }, {});
  const sevData = [
    { name: 'critical', count: sevAgg.critical ?? 0, color: '#f43f5e' },
    { name: 'high', count: sevAgg.high ?? 0, color: '#f59e0b' },
    { name: 'medium', count: sevAgg.medium ?? 0, color: '#22d3ee' },
    { name: 'low', count: sevAgg.low ?? 0, color: '#10b981' },
  ];

  return (
    <div className="animate-enter space-y-6">
      {/* Compact Hero Banner */}
      <div
        className="panel relative overflow-hidden rounded-2xl p-6 sm:p-7"
        style={{
          background:
            'linear-gradient(135deg, var(--surface) 0%, var(--accent-soft) 100%)',
        }}
      >
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-500/12 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 font-mono text-[11px] font-medium text-cyan-300">
              <Zap className="h-3 w-3" />
              AUTONOMOUS 6-AGENT CONTAINER DEFENSE
              <span className="text-slate-500">|</span>
              <span className={deployMode === 'enforce' ? 'text-rose-300' : 'text-emerald-300'}>
                {deployMode.toUpperCase()}
              </span>
            </div>
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-white sm:text-4xl">
              From alert to verified containment in{' '}
              <span className="text-cyan-400">&lt; 5 seconds</span>
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
              SwarmSec pairs Suricata IDS with LLM reasoning, Neo4j blast-radius mapping, isolated
              sandbox verification, and safe container remediation — running live right here in your
              browser or connected to your Docker lab.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => onLaunchPreset(ATTACK_PRESETS[0])}
              disabled={isRunning}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.28)] transition hover:bg-cyan-300 disabled:opacity-60"
            >
              <Play className="h-4 w-4 fill-current" />
              {isRunning ? 'Pipeline Running...' : 'Simulate Port Scan'}
            </button>
            <button
              onClick={() => onNavigate('topology')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-cyan-500/45 hover:text-white"
            >
              <Network className="h-4 w-4 text-cyan-400" />
              Explore Blast Radius
            </button>
            <button
              onClick={onStartTour}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-black/35 px-3.5 py-2.5 text-sm font-medium text-slate-300 transition hover:border-emerald-500/45 hover:text-emerald-200"
            >
              Take 1-Min Tour
            </button>
          </div>
        </div>

        {/* One-Click Attack Strip */}
        <div className="relative mt-6 border-t border-white/8 pt-4">
          <div className="mb-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            Quick Fire Scenarios
          </div>
          <div className="flex flex-wrap gap-2">
            {ATTACK_PRESETS.slice(0, 5).map((preset) => (
              <button
                key={preset.id}
                onClick={() => onLaunchPreset(preset)}
                disabled={isRunning}
                className="group inline-flex items-center gap-2 rounded-lg border border-slate-700/80 bg-black/35 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-400/50 hover:bg-cyan-500/10 disabled:opacity-50"
              >
                <Flame
                  className={`h-3.5 w-3.5 ${
                    preset.severity === 'critical' ? 'text-rose-400' : 'text-amber-400'
                  }`}
                />
                {preset.shortTitle}
                <span className="font-mono text-[10px] text-slate-500 group-hover:text-cyan-300">
                  SID {preset.sid}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <PageGuide
        title="Overview"
        summary="Live executive summary of autonomous detections, sandbox safety rate, and response speedup."
        steps={[
          'Click "Simulate Port Scan" (or any quick-fire scenario above) to watch all 6 agents respond in ~2.4 seconds.',
          'Toggle MONITOR / ENFORCE in the top bar to switch between safe approval and live execution modes.',
          'Click any row in Recent Autonomous Incidents to inspect its full forensic timeline and exported JSON.',
        ]}
        whyItMatters="Gives SOC leads and executives instant visibility into threat volume, safety pass rates, and how much faster SwarmSec responds versus a 30+ minute manual playbook."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <KpiCard
          label="Detections"
          value={totalStats.detections}
          sub="Suricata + Layer 2 LLM"
          icon={<Radar className="h-4 w-4" />}
          accent="cyan"
        />
        <KpiCard
          label="Blast Analyses"
          value={totalStats.contexts}
          sub="Neo4j CAN_REACH queries"
          icon={<Network className="h-4 w-4" />}
          accent="amber"
        />
        <KpiCard
          label="Sandbox Pass"
          value={`${passRate}%`}
          sub={`${totalStats.passed} pass · ${totalStats.failed} blocked`}
          icon={<ShieldCheck className="h-4 w-4" />}
          accent="emerald"
        />
        <KpiCard
          label="Auto-Remediated"
          value={totalStats.autoRemediated}
          sub={`${totalStats.escalated} escalated to human`}
          icon={<Activity className="h-4 w-4" />}
          accent="emerald"
        />
        <KpiCard
          label="Avg Response"
          value={formatLatency(totalStats.avgLatencyMs)}
          sub={`vs ${RECORDED_BASELINE.baseline_manual_seconds / 60}m manual SOC`}
          icon={<Clock className="h-4 w-4" />}
          accent="cyan"
        />
      </div>

      {/* Live Pipeline Visualizer */}
      <PipelineFlow
        stages={stages}
        activePacketLabel={activePacketLabel}
        onSelectStage={() => onNavigate('pipeline')}
      />

      {/* Charts Row */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Scenario Distribution */}
        <div className="panel rounded-2xl p-5">
          <div className="mb-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-300">
            Attack Scenarios
          </div>
          <p className="mb-3 text-xs text-slate-500">Tracked across session &amp; baseline runs</p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={scenarioData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={3}
                  stroke="none"
                >
                  {scenarioData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--surface)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: 'var(--ink)',
                  }}
                  itemStyle={{ color: 'var(--ink)' }}
                  labelStyle={{ color: 'var(--ink)', fontWeight: 700 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-x-3 gap-y-1.5 text-[11px]">
            {scenarioData.map((s) => (
              <span key={s.name} className="inline-flex items-center gap-1.5 text-slate-300">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                {s.name} ({s.value})
              </span>
            ))}
          </div>
        </div>

        {/* Severity Breakdown */}
        <div className="panel rounded-2xl p-5">
          <div className="mb-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-300">
            Severity Distribution
          </div>
          <p className="mb-3 text-xs text-slate-500">Remediation plans by risk tier</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sevData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(2, 132, 199, 0.08)' }}
                  contentStyle={{
                    backgroundColor: 'var(--surface)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: 'var(--ink)',
                  }}
                  itemStyle={{ color: 'var(--ink)' }}
                  labelStyle={{ color: 'var(--ink)', fontWeight: 700 }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={44}>
                  {sevData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Response Time Advantage */}
        <div className="panel flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="mb-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-300">
              SwarmSec vs Manual SOC
            </div>
            <p className="mb-5 text-xs text-slate-500">Alert-to-containment speedup benchmark</p>

            <div className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-cyan-300">SwarmSec Autonomous</span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {formatLatency(totalStats.avgLatencyMs)}
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full w-[2%] min-w-[14px] rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400" />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-400">Suricata Only (Manual)</span>
                  <span className="font-mono text-slate-400 tabular-nums">&gt; 30m 00s</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full w-full rounded-full bg-rose-500/45" />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3.5">
            <div className="font-[family-name:var(--font-display)] text-2xl font-bold text-emerald-300 tabular-nums">
              ~{Math.round(RECORDED_BASELINE.baseline_manual_seconds / (totalStats.avgLatencyMs / 1000))}× Faster
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Zero human bottleneck. Every fix verified across 3 sandbox gates before touching production.
            </p>
          </div>
        </div>
      </div>

      {/* Recent Incidents Preview */}
      <div className="panel overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
              Recent Autonomous Incidents
            </h3>
            <p className="text-xs text-slate-500">Click any row to inspect full forensic trace</p>
          </div>
          <button
            onClick={() => onNavigate('incidents')}
            className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 transition hover:text-cyan-300"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800/80 bg-black/25 font-mono text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">ID</th>
                <th className="px-3 py-2.5">Signature</th>
                <th className="px-3 py-2.5">Scenario</th>
                <th className="px-3 py-2.5">Path</th>
                <th className="px-3 py-2.5">Severity</th>
                <th className="px-3 py-2.5">Outcome</th>
                <th className="px-3 py-2.5 text-right">Time</th>
                <th className="px-4 py-2.5 text-right">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {incidents.slice(0, 6).map((inc) => (
                <tr
                  key={inc.id}
                  onClick={() => onSelectIncident(inc)}
                  className="cursor-pointer transition hover:bg-cyan-500/[0.04]"
                >
                  <td className="px-4 py-3 font-mono font-semibold text-cyan-300 whitespace-nowrap">
                    {inc.id}
                    {inc.is_live_run && (
                      <span className="ml-1 rounded bg-cyan-500/20 px-1 py-0.5 text-[9px] text-cyan-200">
                        NEW
                      </span>
                    )}
                  </td>
                  <td className="max-w-[175px] truncate px-3 py-3 font-medium text-slate-100">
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
                      status={inc.sandbox_status === 'pass' ? 'pass' : 'fail'}
                      label={inc.type === 'auto_remediated' ? 'CONTAINED' : 'ESCALATED'}
                    />
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-slate-300 tabular-nums whitespace-nowrap">
                    {formatLatency(inc.total_latency_ms)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[11px] text-slate-500 whitespace-nowrap">
                    {formatRelativeTime(inc.logged_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
