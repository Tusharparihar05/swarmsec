import { useState } from 'react';
import { Copy, ShieldCheck, Zap } from 'lucide-react';
import type { ContainerName } from '../types/swarmsec';
import { CONTAINER_MAP, CONTAINERS } from '../engine/swarmsecData';
import { computeBlastRadius } from '../engine/swarmsecEngine';
import { TopologyGraph } from '../components/TopologyGraph';
import { PageGuide } from '../components/PageGuide';
import { SectionHeader } from '../components/ui';

export function TopologyPage({
  selectedNode,
  onSelectNode,
  onSimulateFromNode,
}: {
  selectedNode: ContainerName;
  onSelectNode: (name: ContainerName) => void;
  onSimulateFromNode: (name: ContainerName) => void;
}) {
  const [showInfra, setShowInfra] = useState(true);
  const [copied, setCopied] = useState(false);

  const node = CONTAINER_MAP[selectedNode];
  const { blastRadius, paths, cypher } = computeBlastRadius(selectedNode);

  const copyCypher = () => {
    navigator.clipboard.writeText(cypher);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="animate-enter space-y-6">
      <SectionHeader
        eyebrow="Neo4j Context Graph"
        title="Network Topology & Blast Radius"
        description="Click any container node to simulate compromise and execute the live CAN_REACH reachability query from agents/graph_context_agent.py. Notice how admin stays strictly unreachable from web."
        actions={
          <button
            onClick={() => setShowInfra((v) => !v)}
            className="rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-1.5 font-mono text-xs text-slate-300 transition hover:border-cyan-500/45 hover:text-white"
          >
            {showInfra ? 'Hide Infra Links' : 'Show Infra Links'}
          </button>
        }
      />

      {/* Quick node selector */}
      <PageGuide
        title="Topology & Blast Radius"
        summary="Interactive map showing which containers a compromised service can reach — and which stay isolated."
        steps={[
          'Click any container node on the graph (e.g., web, api, db, or admin) to simulate compromise from that host.',
          'Check the amber dashed arrows and Reachable Blast Radius list to trace multi-hop lateral movement paths.',
          'Copy the generated Neo4j Cypher query or hit "Simulate Attack" from the selected node to trigger the full pipeline.',
        ]}
        whyItMatters="Without topology context, teams treat every alert equally. Knowing immediately whether a compromised front end can reach the database or admin console slashes triage time."
      />

      <div className="flex flex-wrap gap-2">
        {CONTAINERS.map((c) => {
          const active = c.name === selectedNode;
          return (
            <button
              key={c.name}
              onClick={() => onSelectNode(c.name)}
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition ${
                active
                  ? 'border-rose-500/60 bg-rose-500/15 text-rose-200'
                  : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-600 hover:text-white'
              }`}
            >
              {c.name}{' '}
              <span className="text-[10px] opacity-65">{c.ip}</span>
            </button>
          );
        })}
      </div>

      {/* Main Graph + Inspector */}
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <TopologyGraph
            selectedNode={selectedNode}
            onSelectNode={onSelectNode}
            showInfra={showInfra}
            height={480}
          />
        </div>

        <div className="space-y-4">
          {/* Selected Node Card */}
          <div className="panel rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-rose-300">
                Simulated Source Node
              </span>
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                {node.tier.toUpperCase()}
              </span>
            </div>
            <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-bold text-white">
              {node.name}
            </h2>
            <p className="mt-0.5 font-mono text-xs text-cyan-300">
              {node.ip} · {node.image} · {node.ports}
            </p>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">{node.description}</p>

            {['web', 'api', 'db', 'admin'].includes(node.name) && (
              <button
                onClick={() => onSimulateFromNode(node.name)}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-rose-500/90 px-3 py-2 text-xs font-semibold text-white transition hover:bg-rose-400"
              >
                <Zap className="h-3.5 w-3.5" />
                Simulate Attack from {node.name}
              </button>
            )}
          </div>

          {/* Blast Radius Output */}
          <div className="panel rounded-2xl p-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                Reachable Blast Radius
              </span>
              <span className="font-mono text-xs font-bold text-white tabular-nums">
                {blastRadius.length} container{blastRadius.length === 1 ? '' : 's'}
              </span>
            </div>
            {blastRadius.length > 0 ? (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {blastRadius.map((n) => (
                    <span
                      key={n}
                      className="rounded-md border border-amber-500/35 bg-amber-500/12 px-2.5 py-1 font-mono text-xs font-semibold text-amber-200"
                    >
                      {n}
                    </span>
                  ))}
                </div>
                <div className="space-y-1.5 border-t border-slate-800 pt-2.5 font-mono text-[11px] text-slate-400">
                  {paths.map((p, idx) => (
                    <div key={idx} className="rounded bg-black/35 px-2.5 py-1.5">
                      {p.join('  →  ')}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                Zero outbound CAN_REACH edges — lateral movement contained at this node.
              </div>
            )}
          </div>

          {/* Live Cypher Query */}
          <div className="panel rounded-2xl p-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                Neo4j Cypher Query
              </span>
              <button
                onClick={copyCypher}
                className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-0.5 font-mono text-[10px] text-slate-300 hover:border-cyan-400 hover:text-white"
              >
                <Copy className="h-3 w-3" />
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="whitespace-pre-wrap break-words rounded-lg border border-slate-800 bg-black/55 p-3 font-mono text-[10.5px] leading-relaxed text-emerald-300">
              {cypher}
            </pre>
            <div className="mt-2 font-mono text-[10px] text-slate-500">
              Result: {JSON.stringify({ reachable: blastRadius })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
