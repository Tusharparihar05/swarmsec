import { ShieldAlert, ShieldCheck } from 'lucide-react';
import type { ContainerName } from '../types/swarmsec';
import {
  CONTAINER_MAP,
  CONTAINERS,
  INFRA_EDGES,
  SECURITY_EDGES,
} from '../engine/swarmsecData';
import { computeBlastRadius } from '../engine/swarmsecEngine';

export function TopologyGraph({
  selectedNode,
  onSelectNode,
  showInfra = true,
  height = 460,
  isolatedHint = true,
}: {
  selectedNode: ContainerName;
  onSelectNode: (name: ContainerName) => void;
  showInfra?: boolean;
  height?: number;
  isolatedHint?: boolean;
}) {
  const { blastRadius, paths } = computeBlastRadius(selectedNode);
  const blastSet = new Set(blastRadius);

  const activeEdgeSet = new Set<string>();
  for (const p of paths) {
    for (let i = 0; i < p.length - 1; i++) {
      activeEdgeSet.add(`${p[i]}->${p[i + 1]}`);
    }
  }

  return (
    <div className="terminal-dark relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0b1220] bg-dot-matrix shadow-sm">
      {/* Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0f172a] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-4 font-mono text-[11px]">
          <span className="inline-flex items-center gap-1.5 text-rose-300">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
            Compromised Source
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-300">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b]" />
            Blast Radius ({blastRadius.length})
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            Protected / Isolated
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-400">
            <span className="h-2.5 w-2.5 rounded-full border border-slate-500 bg-slate-700" />
            Control Plane
          </span>
        </div>
        {isolatedHint && selectedNode === 'web' && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
            <ShieldCheck className="h-3 w-3" />
            admin unreachable from web
          </span>
        )}
        {selectedNode === 'admin' && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 font-mono text-[10px] text-rose-300">
            <ShieldAlert className="h-3 w-3" />
            High privilege — reaches api &amp; db
          </span>
        )}
      </div>

      <svg
        viewBox="0 0 850 510"
        className="w-full"
        style={{ height: `${height}px` }}
        role="img"
        aria-label="SwarmSec container network topology and blast radius graph"
      >
        <defs>
          <marker id="arrow-muted" viewBox="0 0 10 10" refX="30" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
          </marker>
          <marker id="arrow-amber" viewBox="0 0 10 10" refX="30" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
          </marker>
          <marker id="arrow-cyan" viewBox="0 0 10 10" refX="30" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#22d3ee" fillOpacity="0.6" />
          </marker>
          <filter id="glow-red" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Zone backdrops */}
        <rect
          x="35"
          y="40"
          width="770"
          height="305"
          rx="18"
          fill="rgba(15, 23, 42, 0.25)"
          stroke="rgba(148, 163, 184, 0.12)"
          strokeDasharray="4 6"
        />
        <text x="54" y="62" fill="#64748b" fontSize="10" fontFamily="JetBrains Mono, monospace" letterSpacing="1.6">
          DOCKER_LABNET · APPLICATION &amp; SECURITY PLANE
        </text>

        <rect
          x="160"
          y="372"
          width="645"
          height="112"
          rx="16"
          fill="rgba(8, 47, 73, 0.14)"
          stroke="rgba(34, 211, 238, 0.14)"
          strokeDasharray="4 6"
        />
        <text x="180" y="392" fill="#22d3ee" fillOpacity="0.6" fontSize="10" fontFamily="JetBrains Mono, monospace" letterSpacing="1.6">
          SWARMSEC INFRASTRUCTURE PLANE
        </text>

        {/* Explicit blocked edge visual: web X admin */}
        {isolatedHint && (
          <g>
            <line
              x1={CONTAINER_MAP.web.x + 15}
              y1={CONTAINER_MAP.web.y - 26}
              x2={CONTAINER_MAP.admin.x - 28}
              y2={CONTAINER_MAP.admin.y + 18}
              stroke="#10b981"
              strokeOpacity="0.32"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />
            <g
              transform={`translate(${(CONTAINER_MAP.web.x + CONTAINER_MAP.admin.x) / 2 - 4}, ${
                (CONTAINER_MAP.web.y + CONTAINER_MAP.admin.y) / 2 - 2
              })`}
            >
              <rect x="-52" y="-11" width="104" height="22" rx="11" fill="#06281e" stroke="#10b981" strokeOpacity="0.55" />
              <text textAnchor="middle" y="3.5" fill="#6ee7b7" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fontWeight="600">
                ✕ NO EDGE (SAFE)
              </text>
            </g>
          </g>
        )}

        {/* Infrastructure telemetry edges */}
        {showInfra &&
          INFRA_EDGES.map((e) => {
            const a = CONTAINER_MAP[e.from];
            const b = CONTAINER_MAP[e.to];
            return (
              <g key={`${e.from}-${e.to}`}>
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="#22d3ee"
                  strokeOpacity="0.28"
                  strokeWidth="1.4"
                  strokeDasharray="3 5"
                  markerEnd="url(#arrow-cyan)"
                />
                <text
                  x={(a.x + b.x) / 2 + (e.from === 'suricata' ? -24 : 0)}
                  y={(a.y + b.y) / 2 - 6}
                  textAnchor="middle"
                  fill="#67e8f9"
                  fillOpacity="0.6"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {e.label}
                </text>
              </g>
            );
          })}

        {/* Security CAN_REACH edges */}
        {SECURITY_EDGES.map((e) => {
          const a = CONTAINER_MAP[e.from];
          const b = CONTAINER_MAP[e.to];
          const isActive = activeEdgeSet.has(`${e.from}->${e.to}`);
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          return (
            <g key={`${e.from}-${e.to}`}>
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={isActive ? '#f59e0b' : '#475569'}
                strokeWidth={isActive ? 2.8 : 1.8}
                strokeDasharray={isActive ? '8 6' : undefined}
                className={isActive ? 'animate-dash-flow' : undefined}
                markerEnd={isActive ? 'url(#arrow-amber)' : 'url(#arrow-muted)'}
              />
              <rect
                x={mx - 42}
                y={my - 20}
                width="84"
                height="16"
                rx="4"
                fill="#07090d"
                fillOpacity="0.88"
                stroke={isActive ? 'rgba(245,158,11,0.45)' : 'rgba(71,85,105,0.4)'}
              />
              <text
                x={mx}
                y={my - 9}
                textAnchor="middle"
                fill={isActive ? '#fcd34d' : '#94a3b8'}
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {e.label.replace('CAN_REACH ', '')}
              </text>
            </g>
          );
        })}

        {/* Nodes */}
        {CONTAINERS.map((node) => {
          const isSelected = node.name === selectedNode;
          const isBlast = blastSet.has(node.name);
          const isProtectedAdmin = node.name === 'admin' && !isSelected && !isBlast;
          const isInfra = node.tier === 'infra' || node.tier === 'security';

          const stroke = isSelected
            ? '#f43f5e'
            : isBlast
              ? '#f59e0b'
              : isProtectedAdmin
                ? '#10b981'
                : isInfra
                  ? '#22d3ee'
                  : '#64748b';

          const fill = isSelected
            ? '#2a0d15'
            : isBlast
              ? '#241807'
              : isProtectedAdmin
                ? '#072219'
                : isInfra
                  ? '#0c1b29'
                  : '#0e1522';

          return (
            <g
              key={node.name}
              transform={`translate(${node.x}, ${node.y})`}
              onClick={() => onSelectNode(node.name)}
              className="cursor-pointer"
            >
              {isSelected && (
                <circle r="38" fill="none" stroke="#f43f5e" strokeWidth="2" className="animate-threat-pulse" />
              )}
              {isBlast && (
                <circle r="35" fill="none" stroke="#f59e0b" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="4 3" />
              )}
              <rect
                x="-48"
                y="-26"
                width="96"
                height="52"
                rx="12"
                fill={fill}
                stroke={stroke}
                strokeWidth={isSelected || isBlast ? 2.2 : 1.4}
                filter={isSelected ? 'url(#glow-red)' : undefined}
              />
              <circle cx="-33" cy="-11" r="3.5" fill={stroke} />
              <text
                x="4"
                y="-6"
                textAnchor="middle"
                fill="#f8fafc"
                fontSize="12.5"
                fontWeight="700"
                fontFamily="Space Grotesk, sans-serif"
              >
                {node.name}
              </text>
              <text
                x="0"
                y="11"
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="9.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {node.ip}
              </text>
              {(isSelected || isBlast || isProtectedAdmin) && (
                <g transform="translate(0, 32)">
                  <rect
                    x="-40"
                    y="-8"
                    width="80"
                    height="16"
                    rx="8"
                    fill={isSelected ? '#4c0519' : isBlast ? '#451a03' : '#064e3b'}
                    stroke={stroke}
                    strokeOpacity="0.7"
                  />
                  <text
                    textAnchor="middle"
                    y="3"
                    fill={isSelected ? '#fda4af' : isBlast ? '#fde68a' : '#6ee7b7'}
                    fontSize="8"
                    fontWeight="600"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {isSelected ? 'COMPROMISED' : isBlast ? 'BLAST RADIUS' : 'ISOLATED'}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
