import {
  Activity,
  Brain,
  CheckCircle2,
  Database,
  Network,
  Radar,
  Rocket,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { AgentStageId, StageState } from '../types/swarmsec';
import { formatLatency } from '../engine/swarmsecEngine';

const STAGE_META: Array<{
  id: AgentStageId;
  title: string;
  subtitle: string;
  channelOut?: string;
  icon: typeof Radar;
}> = [
  { id: 'suricata', title: 'Suricata IDS', subtitle: 'eve.json tap', channelOut: 'raw alert', icon: Radar },
  { id: 'detection', title: 'Detection', subtitle: 'Rules + LLM', channelOut: 'detections', icon: Brain },
  { id: 'context', title: 'Graph Context', subtitle: 'Neo4j blast', channelOut: 'context', icon: Network },
  { id: 'remediation', title: 'Remediation', subtitle: 'LLM / template', channelOut: 'remediation', icon: Activity },
  { id: 'sandbox', title: 'Sandbox', subtitle: '3-gate verify', channelOut: 'verified', icon: ShieldCheck },
  { id: 'deployment', title: 'Deployment', subtitle: 'Safe / live', channelOut: 'incidents', icon: Rocket },
  { id: 'logger', title: 'Mongo Logger', subtitle: 'Audit trail', icon: Database },
];

export function PipelineFlow({
  stages,
  activePacketLabel,
  onSelectStage,
  compact = false,
}: {
  stages: Record<AgentStageId, StageState>;
  activePacketLabel?: string | null;
  onSelectStage?: (id: AgentStageId) => void;
  compact?: boolean;
}) {
  return (
    <div className="panel rounded-2xl p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            <span
              className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${
                Object.values(stages).some((s) => s.status === 'active')
                  ? 'animate-ping bg-cyan-400'
                  : 'bg-emerald-400/50'
              }`}
            />
            <span
              className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                Object.values(stages).some((s) => s.status === 'active')
                  ? 'bg-cyan-400'
                  : 'bg-emerald-400'
              }`}
            />
          </span>
          <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-slate-200">
            Autonomous Redis Pub/Sub Pipeline
          </h3>
        </div>
        {activePacketLabel ? (
          <span className="rounded-full border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[11px] text-cyan-300">
            {activePacketLabel}
          </span>
        ) : (
          <span className="font-mono text-[11px] text-slate-500">
            4 channels · decoupled async agents
          </span>
        )}
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="flex min-w-[740px] items-stretch justify-between gap-0.5">
          {STAGE_META.map((meta, idx) => {
            const state = stages[meta.id] ?? { id: meta.id, status: 'idle' };
            const Icon = meta.icon;

            const borderCls =
              state.status === 'active'
                ? 'border-cyan-400 bg-cyan-500/10 shadow-[0_0_24px_rgba(34,211,238,0.18)]'
                : state.status === 'done'
                  ? 'border-emerald-500/45 bg-emerald-500/[0.06]'
                  : state.status === 'blocked'
                    ? 'border-rose-500/55 bg-rose-500/[0.08]'
                    : 'border-slate-700/60 bg-slate-900/55';

            const iconCls =
              state.status === 'active'
                ? 'text-cyan-300'
                : state.status === 'done'
                  ? 'text-emerald-400'
                  : state.status === 'blocked'
                    ? 'text-rose-400'
                    : 'text-slate-400';

            return (
              <div key={meta.id} className="flex min-w-0 flex-1 items-center">
                <button
                  type="button"
                  onClick={() => onSelectStage?.(meta.id)}
                  className={`group relative flex h-full w-full min-w-0 flex-col justify-between rounded-xl border p-2.5 text-left transition-all ${borderCls} ${
                    onSelectStage ? 'cursor-pointer hover:border-cyan-400/60' : 'cursor-default'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className={`rounded-lg bg-black/40 p-1.5 ${iconCls}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    {state.status === 'done' && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    )}
                    {state.status === 'blocked' && (
                      <XCircle className="h-3.5 w-3.5 text-rose-400" />
                    )}
                    {state.status === 'active' && (
                      <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-300" />
                    )}
                  </div>

                  <div className={compact ? 'mt-2' : 'mt-3'}>
                    <div className="truncate text-xs font-semibold text-white">{meta.title}</div>
                    <div className="truncate font-mono text-[10px] text-slate-400">{meta.subtitle}</div>
                  </div>

                  {!compact && (
                    <div className="mt-2.5 flex items-center justify-between border-t border-white/5 pt-2">
                      <span className="font-mono text-[10px] text-slate-500">
                        {state.latencyMs !== undefined ? formatLatency(state.latencyMs) : '—'}
                      </span>
                      <span
                        className={`font-mono text-[9px] uppercase tracking-wider ${
                          state.status === 'active'
                            ? 'text-cyan-300'
                            : state.status === 'done'
                              ? 'text-emerald-400'
                              : state.status === 'blocked'
                                ? 'text-rose-400'
                                : 'text-slate-600'
                        }`}
                      >
                        {state.status}
                      </span>
                    </div>
                  )}
                </button>

                {idx < STAGE_META.length - 1 && (
                  <div className="relative flex w-5 shrink-0 flex-col items-center justify-center px-0.5">
                    <div className="relative h-[2px] w-full overflow-hidden rounded-full bg-slate-700/70">
                      {state.status === 'done' && (
                        <div className="h-full w-full bg-emerald-400/70" />
                      )}
                      {state.status === 'active' && (
                        <div className="animate-packet h-full w-4 rounded-full bg-cyan-300 shadow-[0_0_8px_#22d3ee]" />
                      )}
                      {state.status === 'blocked' && (
                        <div className="h-full w-full bg-rose-500/70" />
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
