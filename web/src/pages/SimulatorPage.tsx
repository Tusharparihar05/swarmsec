import { useState } from 'react';
import {
  AlertTriangle,
  Flame,
  KeyRound,
  Layers,
  Play,
  ShieldAlert,
  Sparkles,
  Terminal,
} from 'lucide-react';
import type {
  AgentStageId,
  AttackPreset,
  ContainerName,
  DeployMode,
  IncidentRecord,
  StageState,
} from '../types/swarmsec';
import { ATTACK_PRESETS, SCENARIO_RULES } from '../engine/swarmsecData';
import { classifyScenario, formatLatency } from '../engine/swarmsecEngine';
import { PipelineFlow } from '../components/PipelineFlow';
import { PageGuide } from '../components/PageGuide';
import { ScenarioChip, SectionHeader, SeverityBadge, StatusPill } from '../components/ui';

export function SimulatorPage({
  stages,
  activePacketLabel,
  isRunning,
  deployMode,
  activeEngineLabel,
  isLiveLlm,
  onLaunchPreset,
  onLaunchCustom,
  onSelectIncident,
  onOpenMemory,
  lastIncident,
}: {
  stages: Record<AgentStageId, StageState>;
  activePacketLabel: string | null;
  isRunning: boolean;
  deployMode: DeployMode;
  activeEngineLabel: string;
  isLiveLlm: boolean;
  onLaunchPreset: (preset: AttackPreset, options?: { simulateBadFix?: boolean; burstFlood?: boolean }) => void;
  onLaunchCustom: (input: {
    signature: string;
    srcContainer: ContainerName;
    destContainer: ContainerName;
    proto: string;
    simulateBadFix: boolean;
  }) => void;
  onSelectIncident: (inc: IncidentRecord) => void;
  onOpenMemory: () => void;
  lastIncident: IncidentRecord | null;
}) {
  const [simulateBadFix, setSimulateBadFix] = useState(false);
  const [customSig, setCustomSig] = useState('ET SCAN Potential Lateral SSH Brute Force');
  const [customSrc, setCustomSrc] = useState<ContainerName>('web');
  const [customDest, setCustomDest] = useState<ContainerName>('api');
  const [customProto, setCustomProto] = useState('TCP');

  const liveMatch = classifyScenario(customSig);
  const liveRule = liveMatch ? SCENARIO_RULES[liveMatch] : null;

  return (
    <div className="animate-enter space-y-6">
      <SectionHeader
        eyebrow="Interactive Attack Lab"
        title="Live Attack Simulator"
        description="Fire real SwarmSec attack scenarios or craft your own Suricata alert right in the browser. Watch Layer-1 rules, optional live Groq LLM reasoning, Neo4j blast radius, 3-gate sandbox checks, and deployment execute step by step."
        actions={
          <div className="flex items-center gap-2">
            <StatusPill status={deployMode} />
            <button
              onClick={onOpenMemory}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[10px] transition ${
                isLiveLlm
                  ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-300'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:border-cyan-400'
              }`}
            >
              <KeyRound className="h-3 w-3" />
              {activeEngineLabel}
            </button>
          </div>
        }
      />

      {/* Live Pipeline */}
      <PageGuide
        title="Attack Lab"
        summary="Safely test how SwarmSec detects, reasons about, sandbox-verifies, and contains real attack patterns."
        steps={[
          'Click "Launch Attack" on any card (or "25× Flood" to see 30-second deduplication collapse a noisy burst into 1 incident).',
          'Turn on "Sandbox Gate Stress Test" to see an unsafe AI fix (docker rm) get blocked and escalated automatically.',
          'Scroll down to the Custom Alert Builder to type any Suricata signature — unmatched alerts escalate to LLM review.',
        ]}
        whyItMatters="Lets security engineers validate detection coverage, alert noise reduction, and safety guardrails safely before ever connecting production containers."
      />

      <PipelineFlow stages={stages} activePacketLabel={activePacketLabel} />

      {/* Safety test toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/25 bg-amber-500/[0.05] px-4 py-3">
        <div className="flex items-start gap-2.5 text-xs">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <span className="font-semibold text-amber-200">Sandbox Gate Stress Test:</span>{' '}
            <span className="text-slate-300">
              Enable to intentionally make the Remediation Agent propose a disallowed command (
              <code className="rounded bg-black/40 px-1 py-0.5 font-mono text-rose-300">docker rm</code>
              ) and watch Sandbox Gate 2 block it &amp; escalate safely.
            </span>
          </div>
        </div>
        <button
          onClick={() => setSimulateBadFix((v) => !v)}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition ${
            simulateBadFix
              ? 'border-rose-400 bg-rose-500/40'
              : 'border-slate-600 bg-slate-800'
          }`}
          role="switch"
          aria-checked={simulateBadFix}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
              simulateBadFix ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {/* Preset Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {ATTACK_PRESETS.map((preset) => (
          <div
            key={preset.id}
            className="panel panel-hover flex flex-col justify-between rounded-2xl p-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <ScenarioChip scenario={preset.id === 'unknown-anomaly' ? null : preset.scenario} />
                <SeverityBadge severity={preset.severity} />
              </div>

              <h3 className="mt-3 font-[family-name:var(--font-display)] text-lg font-bold text-white">
                {preset.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{preset.description}</p>

              <div className="mt-3 rounded-lg border border-slate-800 bg-black/45 p-2.5 font-mono text-[11px] text-cyan-200/90">
                <div className="truncate">{preset.payloadPreview}</div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-slate-500">
                <span>{preset.srcContainer} → {preset.destContainer}</span>
                <span>SID {preset.sid}</span>
                <span>{preset.mitre}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 border-t border-slate-800/80 pt-3.5">
              <button
                onClick={() => onLaunchPreset(preset, { simulateBadFix })}
                disabled={isRunning}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {simulateBadFix ? 'Launch (Unsafe Fix)' : 'Launch Attack'}
              </button>
              {preset.burstCount > 1 && (
                <button
                  onClick={() => onLaunchPreset(preset, { simulateBadFix, burstFlood: true })}
                  disabled={isRunning}
                  title="Simulate 25-alert flood to test 30s dedup cooldown"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-2 font-mono text-[10px] text-slate-200 transition hover:border-amber-500/50 hover:text-amber-200 disabled:opacity-50"
                >
                  <Layers className="h-3.5 w-3.5" />
                  25× Flood
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Custom Alert Builder + Live Rule Preview */}
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="panel rounded-2xl p-5 lg:col-span-3">
          <div className="mb-3 flex items-center gap-2">
            <Terminal className="h-4 w-4 text-cyan-400" />
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
              Custom Suricata Alert Builder
            </h3>
          </div>
          <p className="mb-4 text-xs text-slate-400">
            Test any alert signature against the exact regex rules from{' '}
            <code className="font-mono text-cyan-300">agents/rule_layer.py</code>. Unmatched signatures
            automatically escalate to Layer-2 LLM reasoning.
          </p>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Alert Signature
              </label>
              <input
                type="text"
                value={customSig}
                onChange={(e) => setCustomSig(e.target.value)}
                placeholder="e.g., Possible Reverse Shell or ET POLICY Unusual TLS"
                className="w-full rounded-lg border border-slate-700 bg-black/50 px-3 py-2 font-mono text-xs text-white outline-none transition focus:border-cyan-400"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Source
                </label>
                <select
                  value={customSrc}
                  onChange={(e) => setCustomSrc(e.target.value as ContainerName)}
                  className="w-full rounded-lg border border-slate-700 bg-black/50 px-2.5 py-2 font-mono text-xs text-white outline-none focus:border-cyan-400"
                >
                  <option value="web">web</option>
                  <option value="api">api</option>
                  <option value="admin">admin</option>
                  <option value="db">db</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Target
                </label>
                <select
                  value={customDest}
                  onChange={(e) => setCustomDest(e.target.value as ContainerName)}
                  className="w-full rounded-lg border border-slate-700 bg-black/50 px-2.5 py-2 font-mono text-xs text-white outline-none focus:border-cyan-400"
                >
                  <option value="api">api</option>
                  <option value="db">db</option>
                  <option value="web">web</option>
                  <option value="admin">admin</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Protocol
                </label>
                <select
                  value={customProto}
                  onChange={(e) => setCustomProto(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-black/50 px-2.5 py-2 font-mono text-xs text-white outline-none focus:border-cyan-400"
                >
                  <option value="TCP">TCP</option>
                  <option value="UDP">UDP</option>
                  <option value="ICMP">ICMP</option>
                  <option value="ARP">ARP</option>
                </select>
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-black/40 p-3 font-mono text-[11px]">
              {liveRule ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-emerald-300">
                    Layer 1 Match: <strong>{liveRule.label}</strong>
                  </span>
                  <span className="text-slate-400">
                    Threshold: {liveRule.minCount} / {liveRule.windowSeconds}s
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-violet-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  No Layer-1 regex match — will escalate to Layer-2 LLM Reasoning!
                </div>
              )}
            </div>

            <button
              onClick={() =>
                onLaunchCustom({
                  signature: customSig.trim() || 'Custom Suricata Alert',
                  srcContainer: customSrc,
                  destContainer: customDest,
                  proto: customProto,
                  simulateBadFix,
                })
              }
              disabled={isRunning}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
            >
              <Flame className="h-3.5 w-3.5" />
              Inject Custom Alert into SwarmSec
            </button>
          </div>
        </div>

        {/* Last Execution Receipt */}
        <div className="panel rounded-2xl p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
              Latest Incident Receipt
            </span>
            {lastIncident && (
              <StatusPill
                status={lastIncident.sandbox_status === 'pass' ? 'pass' : 'fail'}
                label={lastIncident.type === 'auto_remediated' ? 'CONTAINED' : 'ESCALATED'}
              />
            )}
          </div>

          {lastIncident ? (
            <div className="space-y-3 text-xs">
              <div>
                <div className="font-mono text-[10px] text-cyan-400">{lastIncident.id}</div>
                <div className="mt-0.5 font-semibold text-white">{lastIncident.signature}</div>
                <div className="mt-1 font-mono text-[11px] text-slate-400">
                  {lastIncident.src_container} ({lastIncident.src_ip}) · Total{' '}
                  <span className="text-emerald-400">{formatLatency(lastIncident.total_latency_ms)}</span>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-black/40 p-3">
                <div className="mb-1 font-mono text-[10px] uppercase text-slate-500">Blast Radius</div>
                <div className="font-mono text-amber-300">
                  {lastIncident.blast_radius.length
                    ? lastIncident.blast_radius.join(' → ')
                    : 'No downstream reachable containers'}
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-black/40 p-3">
                <div className="mb-1 font-mono text-[10px] uppercase text-slate-500">
                  Proposed Fix ({lastIncident.remediation_source})
                </div>
                <p className="mb-2 text-slate-300">{lastIncident.description}</p>
                <div className="space-y-1 font-mono text-[10px] text-cyan-200">
                  {lastIncident.commands.map((c, i) => (
                    <div key={i} className="break-all">$ {c}</div>
                  ))}
                </div>
              </div>

              {lastIncident.type === 'escalated' && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-[11px] text-rose-200">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{lastIncident.sandbox_reason}</span>
                </div>
              )}

              <button
                onClick={() => onSelectIncident(lastIncident)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800/80 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-500/50 hover:text-white"
              >
                Open Full Forensic Trace
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Launch an attack scenario to see the live receipt here.</p>
          )}
        </div>
      </div>
    </div>
  );
}
