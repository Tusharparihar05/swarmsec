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
import { Check, Clock, ShieldCheck, X } from 'lucide-react';
import { CAPABILITY_MATRIX, RECORDED_BASELINE } from '../engine/swarmsecData';
import { formatLatency } from '../engine/swarmsecEngine';
import { KpiCard, SectionHeader } from '../components/ui';
import { PageGuide } from '../components/PageGuide';

export function EvaluationPage({
  totalStats,
}: {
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
  const funnelData = [
    { stage: 'Detections', count: totalStats.detections, color: '#22d3ee' },
    { stage: 'Contexts', count: totalStats.contexts, color: '#38bdf8' },
    { stage: 'Remediations', count: totalStats.remediations, color: '#f59e0b' },
    { stage: 'Verified', count: totalStats.verified, color: '#10b981' },
    { stage: 'Auto-Fixed', count: totalStats.autoRemediated, color: '#059669' },
  ];

  const passFailData = [
    { name: 'Passed Sandbox', value: totalStats.passed, color: '#10b981' },
    { name: 'Blocked / Escalated', value: totalStats.failed, color: '#f43f5e' },
  ];

  const passRate =
    totalStats.passed + totalStats.failed > 0
      ? ((totalStats.passed / (totalStats.passed + totalStats.failed)) * 100).toFixed(1)
      : '0.0';

  const speedup = Math.round(
    RECORDED_BASELINE.baseline_manual_seconds / Math.max(totalStats.avgLatencyMs / 1000, 0.5),
  );

  const latencyStages = [
    { stage: 'Suricata → Agent', ms: 98, color: '#22d3ee' },
    { stage: 'Rule / LLM Detect', ms: 44, color: '#38bdf8' },
    { stage: 'Neo4j Blast Query', ms: 152, color: '#818cf8' },
    { stage: 'Fix Generation', ms: 850, color: '#f59e0b' },
    { stage: 'Sandbox 3-Gate', ms: 1050, color: '#10b981' },
    { stage: 'Deploy & Log', ms: 145, color: '#14b8a6' },
  ];

  return (
    <div className="animate-enter space-y-6">
      <SectionHeader
        eyebrow="Benchmark & Comparison"
        title="Comparative Evaluation"
        description={`Grounded in real lab telemetry from evaluation_report.json (${new Date(
          RECORDED_BASELINE.generated_at,
        ).toLocaleDateString()}) combined with any live attacks you run in this session.`}
      />

      <PageGuide
        title="Evaluation"
        summary="Objective benchmark comparing SwarmSec against Suricata-only, Falco, and classic multi-agent IDS tools."
        steps={[
          'Inspect the Pipeline Throughput Funnel to see how threshold windows and dedup shrink raw alerts into clean incidents.',
          'Review Typical Stage-Wise Latency to see where time is spent (mostly LLM fix generation and sandbox testing).',
          'Scroll to the Capability Matrix for a side-by-side comparison suitable for technical reviews and leadership decks.',
        ]}
        whyItMatters="Measurable outcomes — containment time, sandbox pass rate, and blocked unsafe fixes — help teams justify adopting autonomous defense."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label="Sandbox Pass Rate"
          value={`${passRate}%`}
          sub={`${totalStats.passed} passed / ${totalStats.failed} blocked`}
          icon={<ShieldCheck className="h-4 w-4" />}
          accent="emerald"
        />
        <KpiCard
          label="Mean Containment"
          value={formatLatency(totalStats.avgLatencyMs)}
          sub="Alert → Verified Deploy"
          icon={<Clock className="h-4 w-4" />}
          accent="cyan"
        />
        <KpiCard
          label="Speedup vs Manual"
          value={`~${speedup}×`}
          sub="vs 30-min SOC baseline"
          icon={<Clock className="h-4 w-4" />}
          accent="amber"
        />
        <KpiCard
          label="Escalation Safety"
          value={totalStats.escalated}
          sub="Unsafe LLM plans stopped"
          icon={<ShieldCheck className="h-4 w-4" />}
          accent="rose"
        />
      </div>

      {/* Funnel + Pass/Fail */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="panel rounded-2xl p-5 lg:col-span-2">
          <div className="mb-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-300">
            Pipeline Throughput Funnel
          </div>
          <p className="mb-4 text-xs text-slate-500">
            30s deduplication and threshold windows collapse raw alerts into actionable incidents
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData} layout="vertical" margin={{ top: 0, right: 20, left: 20, bottom: 0 }}>
                <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="stage" tick={{ fill: '#cbd5e1', fontSize: 11 }} axisLine={false} tickLine={false} width={96} />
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
                <Bar dataKey="count" radius={[0, 6, 6, 0]} maxBarSize={28}>
                  {funnelData.map((entry) => (
                    <Cell key={entry.stage} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel rounded-2xl p-5">
          <div className="mb-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-300">
            Sandbox Verification
          </div>
          <p className="mb-3 text-xs text-slate-500">Gate outcomes before deployment</p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={passFailData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={78} paddingAngle={3} stroke="none">
                  {passFailData.map((e) => (
                    <Cell key={e.name} fill={e.color} />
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
          <div className="flex flex-col gap-1.5 text-xs">
            {passFailData.map((e) => (
              <div key={e.name} className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: e.color }} />
                  {e.name}
                </span>
                <span className="font-mono font-semibold text-white tabular-nums">{e.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stage-wise Latency Chart */}
      <div className="panel rounded-2xl p-5">
        <div className="mb-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-300">
          Typical Stage-Wise Latency (ms)
        </div>
        <p className="mb-4 text-xs text-slate-500">
          LLM remediation and isolated Docker sandbox execution account for ~80% of total response time (~2.34s typical)
        </p>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={latencyStages} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
              <XAxis dataKey="stage" tick={{ fill: '#94a3b8', fontSize: 10.5 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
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
              <Bar dataKey="ms" radius={[6, 6, 0, 0]} maxBarSize={52}>
                {latencyStages.map((s) => (
                  <Cell key={s.stage} fill={s.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Capability Comparison Matrix */}
      <div className="panel overflow-hidden rounded-2xl">
        <div className="border-b border-slate-800 px-5 py-3.5">
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
            Capability Matrix — SwarmSec vs Existing Tools
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-black/25 font-mono text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Capability</th>
                <th className="px-4 py-3 text-center">Suricata</th>
                <th className="px-4 py-3 text-center">Falco</th>
                <th className="px-4 py-3 text-center">Classic MAS-IDS</th>
                <th className="px-5 py-3 text-center text-cyan-300">SwarmSec (Ours)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {CAPABILITY_MATRIX.map((row) => (
                <tr key={row.capability} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-3 font-medium text-slate-200">{row.capability}</td>
                  {[row.suricata, row.falco, row.classic].map((val, i) => (
                    <td key={i} className="px-4 py-3 text-center font-mono text-slate-400">
                      {val === 'Yes' ? (
                        <Check className="mx-auto h-4 w-4 text-emerald-400/75" />
                      ) : val === 'No' ? (
                        <X className="mx-auto h-4 w-4 text-slate-600" />
                      ) : (
                        val
                      )}
                    </td>
                  ))}
                  <td className="bg-cyan-500/[0.05] px-5 py-3 text-center font-mono font-semibold text-cyan-300">
                    {row.swarmsec === 'Yes' ? (
                      <Check className="mx-auto h-4 w-4 text-cyan-300" />
                    ) : (
                      row.swarmsec
                    )}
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
