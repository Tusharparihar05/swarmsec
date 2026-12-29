import { CheckCircle2, Code2, ShieldAlert } from 'lucide-react';
import { AGENTS_SPEC, SCENARIO_RULES, SURICATA_RULES } from '../engine/swarmsecData';
import type { ScenarioId } from '../types/swarmsec';
import { PageGuide } from '../components/PageGuide';
import { WhySuricataSection } from '../components/WhySuricataSection';
import { ScenarioChip, SectionHeader } from '../components/ui';

export function AgentsPage() {
  return (
    <div className="animate-enter space-y-6">
      <SectionHeader
        eyebrow="Multi-Agent Blueprint"
        title="Swarm Agents, Why Suricata & Rules"
        description="Six specialized Python processes coordinate asynchronously over Redis Pub/Sub — mirroring a real Security Operations Center with isolated detection, blast-radius, remediation, and sandbox verification roles."
      />

      <PageGuide
        title="Agents & Rules"
        summary="Understand why we chose Suricata, how each of the 6 AI agents cooperates, and what signatures trigger alerts."
        steps={[
          'Read the Why Suricata section to see why open-source multi-threaded IDS is paired with AI agents instead of running alone.',
          'Browse each Agent Card to see its exact Redis input/output channel and fallback safety behavior.',
          'Scroll to Layer 1 Thresholds and Custom Suricata Rules to inspect SID 1000002–1000006 verbatim.',
        ]}
        whyItMatters="Clear separation of duties lets security teams audit, swap, or scale any single agent (e.g., changing LLM provider or adding Slack notifications) without rewriting the entire platform."
      />

      <WhySuricataSection />

      {/* Agent Cards */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {AGENTS_SPEC.map((agent) => (
          <div key={agent.id} className="panel panel-hover flex flex-col rounded-2xl p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] font-semibold tracking-widest text-cyan-400">
                  AGENT {agent.num}
                </span>
                <h3 className="mt-0.5 font-[family-name:var(--font-display)] text-lg font-bold text-white">
                  {agent.name}
                </h3>
              </div>
              <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                {agent.file.split('/')[1]}
              </span>
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-slate-400">{agent.summary}</p>

            <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg border border-slate-800 bg-black/40 p-2.5 font-mono text-[10px]">
              <div>
                <div className="text-slate-500">SUB</div>
                <div className="truncate text-slate-200">{agent.subscribes}</div>
              </div>
              <div>
                <div className="text-slate-500">PUB</div>
                <div className="truncate text-cyan-300">{agent.publishes}</div>
              </div>
              <div className="col-span-2 border-t border-slate-800 pt-1.5">
                <span className="text-slate-500">ENGINE:</span>{' '}
                <span className="text-emerald-300">{agent.model}</span>
              </div>
            </div>

            <ul className="mt-4 space-y-1.5 text-xs text-slate-300">
              {agent.highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400/85" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Layer-1 Rule Engine */}
      <div className="panel overflow-hidden rounded-2xl">
        <div className="border-b border-slate-800 px-5 py-3.5">
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
            Layer 1 Deterministic Thresholds — agents/rule_layer.py
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-black/25 font-mono text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-2.5">Scenario</th>
                <th className="px-4 py-2.5">Regex Pattern</th>
                <th className="px-4 py-2.5">Window</th>
                <th className="px-4 py-2.5">Min Events</th>
                <th className="px-5 py-2.5">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {(Object.keys(SCENARIO_RULES) as ScenarioId[]).map((key) => {
                const r = SCENARIO_RULES[key];
                return (
                  <tr key={key} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3 whitespace-nowrap">
                      <ScenarioChip scenario={key} />
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-cyan-200">{r.regex}</td>
                    <td className="px-4 py-3 font-mono text-slate-200">{r.windowSeconds}s</td>
                    <td className="px-4 py-3 font-mono text-slate-200">{r.minCount}</td>
                    <td className="px-5 py-3 text-slate-400">{r.rationale}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Custom Suricata Rules */}
      <div className="panel rounded-2xl p-5">
        <div className="mb-4 flex items-center gap-2">
          <Code2 className="h-4 w-4 text-cyan-400" />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
            Custom Suricata Signatures — docker/suricata/rules/local.rules
          </h3>
        </div>
        <div className="space-y-3">
          {SURICATA_RULES.map((rule) => (
            <div key={rule.sid} className="rounded-xl border border-slate-800 bg-black/45 p-3.5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-cyan-300">SID {rule.sid}</span>
                  <span className="text-xs font-semibold text-white">{rule.title}</span>
                  <ScenarioChip scenario={rule.scenario} />
                </div>
                {rule.status === 'active' ? (
                  <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                    LOADED
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                    <ShieldAlert className="h-3 w-3" />
                    SENSOR FLAG
                  </span>
                )}
              </div>
              <pre className="whitespace-pre-wrap break-words font-mono text-[10.5px] leading-relaxed text-emerald-200/90">
                {rule.rule}
              </pre>
              {rule.note && (
                <p className="mt-2 text-[11px] text-amber-300/85">{rule.note}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
