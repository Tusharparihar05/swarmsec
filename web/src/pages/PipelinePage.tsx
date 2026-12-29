import { useState } from 'react';
import {
  CheckCircle2,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Trash2,
  XCircle,
} from 'lucide-react';
import type {
  AgentStageId,
  BusMessage,
  DeployMode,
  StageState,
} from '../types/swarmsec';
import { REDIS_CHANNELS } from '../engine/swarmsecData';
import {
  classifyDeployment,
  sanitizeCommand,
  verifyCommandsInSandbox,
} from '../engine/swarmsecEngine';
import { PipelineFlow } from '../components/PipelineFlow';
import { PageGuide } from '../components/PageGuide';
import { SectionHeader, StatusPill } from '../components/ui';

const SANDBOX_SAMPLES = [
  'docker network disconnect bridge web',
  'docker exec -it api iptables -A INPUT -s 172.18.0.2 -j DROP',
  'docker rm api',
  'rm -rf /',
  'docker inspect web',
  'docker network disconnect <network_name> api',
];

export function PipelinePage({
  stages,
  activePacketLabel,
  messages,
  deployMode,
  onClearMessages,
}: {
  stages: Record<AgentStageId, StageState>;
  activePacketLabel: string | null;
  messages: BusMessage[];
  deployMode: DeployMode;
  onClearMessages: () => void;
}) {
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [sandboxInput, setSandboxInput] = useState(
    'docker exec -it web iptables -A INPUT -s 172.18.0.2 -j DROP',
  );

  const filtered =
    channelFilter === 'all'
      ? messages
      : messages.filter((m) => m.channel === channelFilter);

  const verification = verifyCommandsInSandbox([sandboxInput]);
  const sanitized = sanitizeCommand(sandboxInput);
  const deployPreview = classifyDeployment([sandboxInput], deployMode, 'web')[0];
  const check = verification.results[0];

  return (
    <div className="animate-enter space-y-6">
      <SectionHeader
        eyebrow="Redis Pub/Sub & Safety Gates"
        title="Pipeline Console & Sandbox Tester"
        description="Inspect live JSON frames traversing SwarmSec's Redis channels and stress-test ANY remediation command against the exact 3-gate Sandbox Verifier and Deployment Sanitizer."
        actions={
          <button
            onClick={onClearMessages}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs text-slate-300 transition hover:border-rose-500/50 hover:text-rose-200"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Stream
          </button>
        }
      />

      <PageGuide
        title="Pipeline & Sandbox"
        summary="Inspect every message moving between agents and test arbitrary commands against the 3 safety gates."
        steps={[
          'Click any sample command chip (like "docker rm api" or "rm -rf /") or type your own command in the Sandbox Tester.',
          'Watch Gates 1–3 check danger patterns, allowed tools/subcommands, and alpine:3.18 execution in real time.',
          'Filter the Redis stream terminal below by channel to inspect exact JSON payloads sent between SwarmSec agents.',
        ]}
        whyItMatters="Blind auto-remediation can accidentally take production offline. SwarmSec proves every command is sanitized and sandbox-checked before it is allowed to run."
      />

      <PipelineFlow stages={stages} activePacketLabel={activePacketLabel} />

      {/* Interactive 3-Gate Sandbox Command Tester */}
      <div className="panel rounded-2xl p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
              Interactive 3-Gate Sandbox Tester
            </h3>
          </div>
          <StatusPill status={deployMode} />
        </div>
        <p className="mb-3 text-xs text-slate-400">
          Mirrors <code className="font-mono text-cyan-300">agents/sandbox_agent.py</code> +{' '}
          <code className="font-mono text-cyan-300">agents/deployment_agent.py</code>. Try typing
          unsafe commands, placeholders, or <code className="font-mono">-it</code> flags!
        </p>

        <input
          type="text"
          value={sandboxInput}
          onChange={(e) => setSandboxInput(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-black/60 px-4 py-2.5 font-mono text-xs text-white outline-none transition focus:border-cyan-400"
          placeholder="Enter a Docker or iptables remediation command..."
        />

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {SANDBOX_SAMPLES.map((sample) => (
            <button
              key={sample}
              onClick={() => setSandboxInput(sample)}
              className="rounded-md border border-slate-800 bg-slate-900/70 px-2 py-1 font-mono text-[10px] text-slate-400 transition hover:border-cyan-500/45 hover:text-cyan-200"
            >
              {sample}
            </button>
          ))}
        </div>

        {check && (
          <div className="mt-4 grid gap-3 md:grid-cols-4">
            <div
              className={`rounded-xl border p-3 ${
                check.gate1_danger
                  ? 'border-emerald-500/30 bg-emerald-500/[0.06]'
                  : 'border-rose-500/40 bg-rose-500/10'
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[10px] uppercase text-slate-300">
                <span>Gate 1 · Danger</span>
                {check.gate1_danger ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-400" />
                )}
              </div>
              <div className="mt-1.5 text-xs text-slate-300">
                {check.gate1_danger ? 'No destructive signature matched' : 'Blocked by danger pattern'}
              </div>
            </div>

            <div
              className={`rounded-xl border p-3 ${
                check.gate2_allowlist
                  ? 'border-emerald-500/30 bg-emerald-500/[0.06]'
                  : 'border-rose-500/40 bg-rose-500/10'
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[10px] uppercase text-slate-300">
                <span>Gate 2 · Allow-List</span>
                {check.gate2_allowlist ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-400" />
                )}
              </div>
              <div className="mt-1.5 text-xs text-slate-300">
                {check.gate2_allowlist ? 'Tool & subcommand permitted' : 'Unauthorized tool/subcommand'}
              </div>
            </div>

            <div
              className={`rounded-xl border p-3 ${
                check.gate3_exec
                  ? 'border-emerald-500/30 bg-emerald-500/[0.06]'
                  : 'border-rose-500/40 bg-rose-500/10'
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[10px] uppercase text-slate-300">
                <span>Gate 3 · Sandbox</span>
                {check.gate3_exec ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-400" />
                )}
              </div>
              <div className="mt-1.5 break-words font-mono text-[10px] leading-snug text-slate-300">
                {check.output}
              </div>
            </div>

            <div className="rounded-xl border border-slate-700/80 bg-black/45 p-3">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase text-cyan-300">
                <span>Sanitizer &amp; Deploy</span>
                <StatusPill
                  status={
                    !check.passed
                      ? 'fail'
                      : deployPreview.action === 'failed'
                        ? 'fail'
                        : deployPreview.action
                  }
                  label={!check.passed ? 'BLOCKED' : undefined}
                />
              </div>
              <div className="mt-1.5 truncate font-mono text-[10px] text-slate-200" title={sanitized}>
                → {sanitized}
              </div>
              <div className="mt-1 truncate text-[10px] text-slate-400">
                {check.passed ? deployPreview.output : 'Will NOT execute — escalated'}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Redis Channel Reference Cards */}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {REDIS_CHANNELS.map((ch) => (
          <div key={ch.channel} className="panel rounded-xl p-4">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold text-cyan-300">
              <Radio className="h-3.5 w-3.5" />
              {ch.channel}
            </div>
            <div className="mt-2 text-[11px] text-slate-400">
              <span className="text-slate-500">Pub:</span> {ch.publisher}
            </div>
            <div className="text-[11px] text-slate-400">
              <span className="text-slate-500">Sub:</span> {ch.subscribers.join(', ')}
            </div>
            <div className="mt-2 rounded bg-black/45 p-1.5 font-mono text-[9.5px] text-slate-400">
              {ch.schema}
            </div>
          </div>
        ))}
      </div>

      {/* Live Event Stream Terminal */}
      <div className="terminal-dark overflow-hidden rounded-2xl border border-slate-800 bg-[#0f172a] shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0b1220] px-4 py-3">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold text-slate-200">
            <Terminal className="h-4 w-4 text-emerald-400" />
            PSUBSCRIBE &quot;swarmsec:*&quot; ({filtered.length} events)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['all', 'suricata:eve.json', 'swarmsec:detections', 'swarmsec:context', 'swarmsec:remediation', 'swarmsec:verified', 'mongodb:incidents'].map(
              (ch) => (
                <button
                  key={ch}
                  onClick={() => setChannelFilter(ch)}
                  className={`rounded-md border px-2 py-1 font-mono text-[10px] transition ${
                    channelFilter === ch
                      ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                      : 'border-slate-700 bg-slate-900/60 text-slate-400 hover:text-white'
                  }`}
                >
                  {ch === 'all' ? 'All' : ch.split(':')[1]}
                </button>
              ),
            )}
          </div>
        </div>

        <div className="max-h-[460px] space-y-2.5 overflow-y-auto bg-[#0b1220] p-4 font-mono text-[11px]">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-slate-500">
              <ShieldAlert className="mb-2 h-6 w-6 opacity-50" />
              <p>No Redis messages yet. Launch an attack in Overview or Attack Simulator to stream live events.</p>
            </div>
          ) : (
            filtered.map((msg) => (
              <div
                key={msg.id}
                className="rounded-lg border border-slate-800/80 bg-[#0a0f16] p-3 transition hover:border-cyan-500/35"
              >
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-cyan-300">{msg.channel}</span>
                  <span className="text-[10px] text-slate-500">
                    {msg.publisher} → [{msg.subscribers.join(', ')}] ·{' '}
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <pre className="overflow-x-auto text-[10.5px] leading-relaxed text-emerald-200/90">
                  {JSON.stringify(msg.payload, null, 2)}
                </pre>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
