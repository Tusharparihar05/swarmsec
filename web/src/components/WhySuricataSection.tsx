import { AlertTriangle, CheckCircle2, Cpu, FileJson2, Layers, Shield, Zap } from 'lucide-react';

const SURICATA_REASONS = [
  {
    icon: Zap,
    title: 'Multi-Threaded Wire Speed',
    body: 'Unlike legacy single-threaded Snort 2.x, Suricata inspects packets across all CPU cores natively — scaling cleanly as container traffic grows.',
  },
  {
    icon: FileJson2,
    title: 'Structured EVE JSON Telemetry',
    body: 'Every alert, flow, HTTP request, and TLS handshake emits machine-readable JSON (eve.json), giving our Detection Agent zero-ambiguity input.',
  },
  {
    icon: Layers,
    title: 'Zero-Tap Namespace Sniffing',
    body: 'By running in container:web shared network mode, Suricata observes live container traffic with no mirror ports, kernel eBPF patches, or host reboots.',
  },
  {
    icon: Cpu,
    title: 'Open Rules + Emerging Threats',
    body: 'Combines 52,000+ community Emerging Threats signatures with custom SwarmSec rules (SID 1000002–1000006) — zero per-gigabyte vendor licensing.',
  },
];

const IDS_ALTERNATIVES = [
  {
    tool: 'Suricata',
    chosen: true,
    focus: 'Network IDS (Multi-threaded)',
    strength: 'Rich EVE JSON, fast custom rules, easy container sidecar',
    gap: 'No container context, blast radius, or auto-remediation alone',
  },
  {
    tool: 'Snort',
    chosen: false,
    focus: 'Legacy Network IDS',
    strength: 'Large classic rule library',
    gap: 'Historically single-threaded; heavier JSON integration workflow',
  },
  {
    tool: 'Zeek (Bro)',
    chosen: false,
    focus: 'Protocol Metadata Analyzer',
    strength: 'Deep forensic protocol logs',
    gap: 'Requires custom Zeek scripting; not drop-in signature alerting',
  },
  {
    tool: 'Falco',
    chosen: false,
    focus: 'Runtime Syscall Security',
    strength: 'Kernel-level process & file monitoring',
    gap: 'Complementary — focuses on syscalls, not east-west network packets',
  },
];

export function WhySuricataSection() {
  return (
    <div className="panel space-y-5 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-300">
            <Shield className="h-3.5 w-3.5" />
            Architecture Decision Record
          </div>
          <h3 className="font-[family-name:var(--font-display)] text-xl font-bold text-white">
            Why SwarmSec Uses Suricata — And Why It Isn’t Enough Alone
          </h3>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-400">
            Teams frequently ask why we chose Suricata over Snort, Zeek, or Falco. Suricata is our
            high-speed <strong className="text-slate-200">sensor layer</strong> — SwarmSec’s 6 AI
            agents supply the <strong className="text-cyan-300">brain, topology context, safety
            sandbox, and automated response</strong> that signature engines lack.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[10px] font-semibold text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Open Source · $0 License
        </span>
      </div>

      {/* 4 Reasons Grid */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {SURICATA_REASONS.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-xl border border-slate-800 bg-black/40 p-4">
              <div className="mb-2.5 inline-flex rounded-lg border border-cyan-500/25 bg-cyan-500/10 p-2 text-cyan-300">
                <Icon className="h-4 w-4" />
              </div>
              <h4 className="text-sm font-semibold text-white">{item.title}</h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.body}</p>
            </div>
          );
        })}
      </div>

      {/* Limitation Callout */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/[0.05] p-3.5 text-xs">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <div className="leading-relaxed text-slate-300">
          <strong className="text-amber-200">Suricata Alone vs. SwarmSec:</strong> On its own,
          Suricata only writes raw alerts like <code className="font-mono text-amber-200">172.18.0.2 → 172.18.0.4 SYN Scan</code>.
          It cannot tell which microservice owns that IP, cannot map whether the database is exposed,
          floods engineers with hundreds of duplicates, and takes zero containment action. SwarmSec
          closes every single one of those gaps automatically.
        </div>
      </div>

      {/* Alternative Comparison Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-800 bg-black/35 font-mono text-[10px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-2.5">Sensor Tool</th>
              <th className="px-4 py-2.5">Primary Focus</th>
              <th className="px-4 py-2.5">Key Strength</th>
              <th className="px-4 py-2.5">Why SwarmSec Adds Agents</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {IDS_ALTERNATIVES.map((row) => (
              <tr
                key={row.tool}
                className={row.chosen ? 'bg-cyan-500/[0.05]' : 'hover:bg-white/[0.02]'}
              >
                <td className="px-4 py-3 font-semibold text-white whitespace-nowrap">
                  {row.tool}
                  {row.chosen && (
                    <span className="ml-2 rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono text-[9px] text-cyan-300">
                      CHOSEN
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-[11px] text-slate-300 whitespace-nowrap">
                  {row.focus}
                </td>
                <td className="px-4 py-3 text-slate-300">{row.strength}</td>
                <td className="px-4 py-3 text-slate-400">{row.gap}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
