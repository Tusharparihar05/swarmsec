import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Flame,
  Network,
  Radar,
  Rocket,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { PageId } from '../types/swarmsec';

const TOUR_STEPS: Array<{
  title: string;
  eyebrow: string;
  icon: typeof Radar;
  color: string;
  body: string;
  bullets: string[];
  targetPage: PageId;
  actionLabel: string;
}> = [
  {
    eyebrow: 'Step 1 of 5 · Welcome',
    title: 'Meet SwarmSec — Autonomous Container Defense',
    icon: ShieldCheck,
    color: 'text-cyan-300 bg-cyan-500/12 border-cyan-400/30',
    body: 'Most security tools only raise noisy alerts and leave engineers scrambling for 30+ minutes. SwarmSec automates the entire incident lifecycle safely in under 5 seconds.',
    bullets: [
      'Works right here in Cloud Simulator mode — zero setup required.',
      'Connects directly to any company’s Docker infrastructure when deployed.',
      'Starts in safe MONITOR mode so teams trust every action before enforcing live.',
    ],
    targetPage: 'overview',
    actionLabel: 'Stay on Overview',
  },
  {
    eyebrow: 'Step 2 of 5 · Why Suricata',
    title: 'Wire-Speed Packet Detection Without Blind Spots',
    icon: Radar,
    color: 'text-amber-300 bg-amber-500/12 border-amber-400/30',
    body: 'Suricata is our open-source, multi-threaded network IDS. It watches live container traffic and emits structured JSON alerts that trigger our AI agents immediately.',
    bullets: [
      'Zero licensing cost and battle-tested across enterprise networks.',
      'Custom rules catch port scans, SQLi, XSS, reverse shells, and ARP spoofing.',
      'Our LLM + Neo4j agents solve what Suricata alone cannot: context and response.',
    ],
    targetPage: 'agents',
    actionLabel: 'Open Agents & Why Suricata',
  },
  {
    eyebrow: 'Step 3 of 5 · Blast Radius',
    title: 'See Exactly What an Attacker Can Reach',
    icon: Network,
    color: 'text-emerald-300 bg-emerald-500/12 border-emerald-400/30',
    body: 'Not all alerts deserve the same urgency. SwarmSec maps your container network in Neo4j so teams know instantly whether a compromised service can reach sensitive databases or admin panels.',
    bullets: [
      'Click any container node to trace live multi-hop attack paths.',
      'Verify security segmentation (e.g., admin is unreachable from web).',
      'Inspect the exact Cypher query executed by the Graph Context Agent.',
    ],
    targetPage: 'topology',
    actionLabel: 'Open Topology & Blast',
  },
  {
    eyebrow: 'Step 4 of 5 · Try It Live',
    title: 'Simulate Real Attacks & Sandbox Safety Gates',
    icon: Flame,
    color: 'text-rose-300 bg-rose-500/12 border-rose-400/30',
    body: 'Launch any attack scenario in the Attack Lab — or flip "Sandbox Gate Stress Test" on to verify how SwarmSec blocks dangerous AI-proposed commands like docker rm before they touch production.',
    bullets: [
      'Fire 25× Alert Floods to see 30-second deduplication prevent alert fatigue.',
      'Type any custom alert signature to watch Layer-1 regex vs Layer-2 LLM triage.',
      'Every fix passes 3 automated safety gates before deployment.',
    ],
    targetPage: 'simulator',
    actionLabel: 'Open Attack Lab',
  },
  {
    eyebrow: 'Step 5 of 5 · Company Rollout',
    title: 'Deploy for Any Team or Enterprise Stack',
    icon: Rocket,
    color: 'text-violet-300 bg-violet-500/12 border-violet-400/30',
    body: 'Use the Integrations & Deploy center to generate a custom .env configuration, switch between MONITOR and ENFORCE policies, add an optional Groq API key, or connect a live Docker lab.',
    bullets: [
      'Roll out in MONITOR mode first for zero-risk team validation.',
      'Export CSV/JSON incident reports for SOC audits and compliance.',
      'Host this console publicly on Vercel or Netlify in under 60 seconds.',
    ],
    targetPage: 'deploy',
    actionLabel: 'Open Deploy & Integrations',
  },
];

export function OnboardingTour({
  open,
  onClose,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (page: PageId) => void;
}) {
  const [index, setIndex] = useState(0);

  if (!open) return null;

  const step = TOUR_STEPS[index];
  const Icon = step.icon;
  const isLast = index === TOUR_STEPS.length - 1;

  const handleClose = () => {
    setIndex(0);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={handleClose}
    >
      <div
        className="animate-enter w-full max-w-xl overflow-hidden rounded-2xl border border-slate-700/80 shadow-2xl"
        style={{ backgroundColor: 'var(--surface)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className={`rounded-xl border p-2.5 ${step.color}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-cyan-400">
                {step.eyebrow}
              </div>
              <h2 className="mt-0.5 font-[family-name:var(--font-display)] text-lg font-bold text-white">
                {step.title}
              </h2>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="rounded-lg border border-slate-700/80 p-1.5 text-slate-400 hover:text-white"
            aria-label="Close tour"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 px-6 py-5">
          <p className="text-sm leading-relaxed text-slate-300">{step.body}</p>

          <ul className="space-y-2 rounded-xl border border-slate-800 bg-black/40 p-4 text-xs text-slate-200">
            {step.bullets.map((b, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                <span className="leading-relaxed">{b}</span>
              </li>
            ))}
          </ul>

          {/* Progress Dots */}
          <div className="flex items-center justify-center gap-1.5 pt-1">
            {TOUR_STEPS.map((_, i) => (
              <button
                key={i}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? 'w-7 bg-cyan-400' : 'w-1.5 bg-slate-700 hover:bg-slate-500'
                }`}
                aria-label={`Go to step ${i + 1}`}
              />
            ))}
          </div>
        </div>

        {/* Footer */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 px-6 py-3.5"
          style={{ backgroundColor: 'var(--surface-muted)' }}
        >
          <button
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white disabled:opacity-35"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onNavigate(step.targetPage);
                handleClose();
              }}
              className="rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20"
            >
              {step.actionLabel}
            </button>
            {isLast ? (
              <button
                onClick={handleClose}
                className="rounded-lg bg-cyan-400 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
              >
                Finish Tour
              </button>
            ) : (
              <button
                onClick={() => setIndex((i) => i + 1)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
              >
                Next <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
