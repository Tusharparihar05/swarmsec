import { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Copy,
  Download,
  Globe,
  KeyRound,
  Plug,
  Rocket,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import type { DeployMode, LiveBackendConfig } from '../types/swarmsec';
import { PageGuide } from '../components/PageGuide';
import { SectionHeader } from '../components/ui';

function CopyBlock({ label, code }: { label: string; code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-xl border border-slate-800 bg-black/50 p-3.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          {label}
        </span>
        <button
          onClick={() => {
            navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
          }}
          className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-0.5 font-mono text-[10px] text-slate-300 hover:border-cyan-400 hover:text-white"
        >
          <Copy className="h-3 w-3" />
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-emerald-300">
        {code}
      </pre>
    </div>
  );
}

const READINESS_ITEMS = [
  'Start in DEPLOY_MODE=monitor for the first 7 days to review proposed fixes with zero risk.',
  'Confirm Suricata shares the target edge container network namespace (or span port).',
  'Verify Neo4j CAN_REACH edges match your real service-to-service firewall rules.',
  'Keep Groq API keys & database passwords in a secrets manager (never commit .env).',
  'Put api_server.py behind TLS + auth/reverse proxy before exposing outside localhost.',
  'Enable ENFORCE mode only on non-critical staging first, then promote per environment.',
];

export function DeployPage({
  activeEngineLabel,
  isLiveLlm,
  onOpenMemory,
  backend,
  onConnectBackend,
}: {
  activeEngineLabel: string;
  isLiveLlm: boolean;
  onOpenMemory: () => void;
  backend: LiveBackendConfig;
  onConnectBackend: (url: string) => Promise<void>;
}) {
  const [urlInput, setUrlInput] = useState(backend.url || 'http://localhost:8000');
  const [testing, setTesting] = useState(false);
  const [activeTab, setActiveTab] = useState<'cloud' | 'docker' | 'k8s' | 'api'>('cloud');

  // Interactive .env generator for companies
  const [envNetwork, setEnvNetwork] = useState('docker_labnet');
  const [envMode, setEnvMode] = useState<DeployMode>('monitor');
  const [envMockLlm, setEnvMockLlm] = useState(false);
  const [envMongo, setEnvMongo] = useState('mongodb://mongodb:27017');
  const [envRedis, setEnvRedis] = useState('redis');
  const [envNeo4j, setEnvNeo4j] = useState('bolt://neo4j:7687');
  const [checked, setChecked] = useState<Record<number, boolean>>({ 0: true });

  const generatedEnv = useMemo(
    () => `# SwarmSec Environment Configuration
# Replace placeholder secrets before production

# LLM Reasoning (https://console.groq.com/keys)
GROQ_API_KEY=gsk_replace_with_your_key
MOCK_LLM=${envMockLlm ? 'true' : 'false'}

# Deployment Safety Policy (monitor | enforce)
DEPLOY_MODE=${envMode}

# Docker & Suricata Integration
DOCKER_NETWORK=${envNetwork}
EVE_LOG_PATH=/var/log/suricata/eve.json

# Infrastructure Connections
REDIS_HOST=${envRedis}
REDIS_PORT=6379
MONGO_URI=${envMongo}
NEO4J_URI=${envNeo4j}
NEO4J_USER=neo4j
NEO4J_PASSWORD=replace_with_strong_password

# Live Dashboard API Bridge
API_PORT=8000`,
    [envMode, envMockLlm, envNetwork, envMongo, envRedis, envNeo4j],
  );

  const downloadEnv = () => {
    const blob = new Blob([generatedEnv], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'swarmsec.env';
    a.click();
    URL.revokeObjectURL(url);
  };

  const testBackend = async () => {
    setTesting(true);
    try {
      await onConnectBackend(urlInput.trim().replace(/\/$/, ''));
    } finally {
      setTesting(false);
    }
  };

  const completedCount = Object.values(checked).filter(Boolean).length;

  return (
    <div className="animate-enter space-y-6">
      <SectionHeader
        eyebrow="Enterprise Adoption & Deployment"
        title="Integrations & Deploy Center"
        description="Adopt SwarmSec for your own engineering team or company in three steps: test risk-free in your browser, generate a ready-to-use config, and roll out safely in MONITOR mode."
      />

      <PageGuide
        title="Integrations & Deploy"
        summary="Connect SwarmSec to a company stack, add an optional LLM key, or generate a production .env file."
        steps={[
          'Use the Config Generator below to customize your Docker network name, MONITOR/ENFORCE mode, and database URIs, then download your .env file.',
          'Optionally paste a Groq API key (stored only in this browser tab) to enable live LLM triage in the Attack Lab.',
          'Use the Production Readiness Checklist before promoting any team from MONITOR mode to automated ENFORCE mode.',
        ]}
        whyItMatters="Security tools only get adopted when teams can roll them out gradually with zero downtime. Monitor-first deployment and downloadable config templates remove onboarding friction."
      />

      {/* 3-Step Company Adoption Strip */}
      <div className="grid gap-3 md:grid-cols-3">
        {[
          {
            step: '01',
            title: 'Evaluate Risk-Free',
            desc: 'Share this hosted web console with your team. Simulate attacks, blast radius, and safety gates with zero infrastructure.',
            badge: 'Ready Now',
            tone: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
          },
          {
            step: '02',
            title: 'Attach in Monitor Mode',
            desc: 'Run Suricata alongside your edge service and launch the 6 agents with DEPLOY_MODE=monitor to audit recommendations safely.',
            badge: 'Recommended Week 1',
            tone: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10',
          },
          {
            step: '03',
            title: 'Promote to Enforce',
            desc: 'Once your team validates alert accuracy and sandbox policies, enable DEPLOY_MODE=enforce for sub-5-second containment.',
            badge: 'Production',
            tone: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
          },
        ].map((item) => (
          <div key={item.step} className="panel rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-slate-500">PHASE {item.step}</span>
              <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${item.tone}`}>
                {item.badge}
              </span>
            </div>
            <h3 className="mt-2 font-[family-name:var(--font-display)] text-base font-bold text-white">
              {item.title}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{item.desc}</p>
          </div>
        ))}
      </div>

      {/* Live Key & Live Backend Connectors */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-cyan-400" />
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
                Company LLM &amp; RAG Memory
              </h3>
            </div>
            <p className="mb-4 text-xs leading-relaxed text-slate-400">
              Connect <strong className="text-slate-200">OpenAI (ChatGPT)</strong>,{' '}
              <strong className="text-slate-200">Groq</strong>, or a private{' '}
              <strong className="text-slate-200">Ollama / vLLM</strong> endpoint and teach SwarmSec
              from your company policies &amp; feedback in one place.
            </p>
            <div className="flex items-center gap-2 text-xs">
              {isLiveLlm ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {activeEngineLabel}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {activeEngineLabel} (add key for live AI)
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onOpenMemory}
            className="mt-4 inline-flex w-fit items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
          >
            Configure LLM &amp; Memory
          </button>
        </div>

        <div className="panel rounded-2xl p-5">
          <div className="mb-2 flex items-center gap-2">
            <Plug className="h-4 w-4 text-emerald-400" />
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
              Optional · Connect Live Docker / Company Stack
            </h3>
          </div>
          <p className="mb-4 text-xs leading-relaxed text-slate-400">
            Running SwarmSec agents against real containers? Start{' '}
            <code className="font-mono text-cyan-300">python api_server.py</code> (stdlib only, zero
            extra dependencies) and enter its URL to sync live MongoDB detection &amp; incident counts.
          </p>

          <div className="flex gap-2">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="http://localhost:8000"
              className="flex-1 rounded-lg border border-slate-700 bg-black/55 px-3 py-2 font-mono text-xs text-white outline-none focus:border-cyan-400"
            />
            <button
              onClick={testBackend}
              disabled={testing}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              {testing ? 'Checking...' : 'Connect'}
            </button>
          </div>

          <div className="mt-3 text-xs">
            {backend.connected ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Connected to live SwarmSec API ({backend.url})
              </span>
            ) : (
              <span className="text-slate-500">
                Standalone Cloud Simulator Mode active.
                {backend.lastChecked ? ` (last check: ${backend.lastChecked})` : ''}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Interactive .env Config Generator */}
      <div className="panel rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-cyan-400" />
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
              Self-Hosted Environment Config Generator
            </h3>
          </div>
          <button
            onClick={downloadEnv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
          >
            <Download className="h-3.5 w-3.5" />
            Download .env
          </button>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-slate-400">
                Docker Network Name
              </label>
              <input
                type="text"
                value={envNetwork}
                onChange={(e) => setEnvNetwork(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-black/50 px-3 py-2 font-mono text-xs text-white outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-slate-400">
                Default Deploy Mode
              </label>
              <select
                value={envMode}
                onChange={(e) => setEnvMode(e.target.value as DeployMode)}
                className="w-full rounded-lg border border-slate-700 bg-black/50 px-3 py-2 font-mono text-xs text-white outline-none focus:border-cyan-400"
              >
                <option value="monitor">monitor (recommended safe)</option>
                <option value="enforce">enforce (live blocking)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-slate-400">
                Redis Host
              </label>
              <input
                type="text"
                value={envRedis}
                onChange={(e) => setEnvRedis(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-black/50 px-3 py-2 font-mono text-xs text-white outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-slate-400">
                Neo4j Bolt URI
              </label>
              <input
                type="text"
                value={envNeo4j}
                onChange={(e) => setEnvNeo4j(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-black/50 px-3 py-2 font-mono text-xs text-white outline-none focus:border-cyan-400"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block font-mono text-[10px] uppercase text-slate-400">
                MongoDB URI
              </label>
              <input
                type="text"
                value={envMongo}
                onChange={(e) => setEnvMongo(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-black/50 px-3 py-2 font-mono text-xs text-white outline-none focus:border-cyan-400"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-800 bg-black/35 px-3 py-2 text-xs text-slate-300 sm:col-span-2">
              <input
                type="checkbox"
                checked={envMockLlm}
                onChange={(e) => setEnvMockLlm(e.target.checked)}
                className="accent-cyan-400"
              />
              Enable <code className="font-mono text-cyan-300">MOCK_LLM=true</code> (air-gapped / zero external API calls)
            </label>
          </div>

          <CopyBlock label="Generated .env Preview" code={generatedEnv} />
        </div>
      </div>

      {/* Tabbed Deployment Guides */}
      <div className="panel space-y-4 rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Rocket className="h-4 w-4 text-cyan-400" />
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
              Deployment Guides
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5 rounded-lg border border-slate-800 bg-black/40 p-1 font-mono text-[10.5px]">
            {[
              { id: 'cloud', label: 'Vercel / Netlify' },
              { id: 'docker', label: 'Docker Stack' },
              { id: 'k8s', label: 'Kubernetes Blueprint' },
              { id: 'api', label: 'API Bridge Endpoints' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`rounded-md px-3 py-1.5 transition ${
                  activeTab === tab.id
                    ? 'bg-cyan-500/20 font-semibold text-cyan-200'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'cloud' && (
          <div className="grid gap-4 lg:grid-cols-2">
            <CopyBlock
              label="Vercel (Recommended · 60s)"
              code={`git clone https://github.com/Tusharparihar05/swarmsec.git
cd swarmsec/web
npm install
npx vercel --prod

# Git Import Settings on vercel.com:
#   Root Directory: web
#   Framework Preset: Vite
#   Build Command: npm run build
#   Output Directory: dist`}
            />
            <CopyBlock
              label="Netlify / Cloudflare Pages"
              code={`cd swarmsec/web
npm install
npm run build

# Drag & drop web/dist to app.netlify.com/drop
# OR via CLI:
npx netlify-cli deploy --prod --dir=dist`}
            />
          </div>
        )}

        {activeTab === 'docker' && (
          <CopyBlock
            label="Full Self-Hosted 8-Container Lab + 6 Agents"
            code={`# 1. Configure environment (use downloaded .env above)
cp .env.example .env

# 2. Launch 8-container topology + Suricata IDS
cd docker && docker compose up -d && cd ..

# 3. Install Python dependencies & launch all 6 agents
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
bash run_all_agents.sh

# 4. Run validation attack suite (in a second terminal)
bash attacks/run_all_attacks.sh`}
          />
        )}

        {activeTab === 'k8s' && (
          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-slate-400">
              SwarmSec’s current implementation targets Docker Compose. For companies planning a
              Kubernetes rollout, below is the recommended conceptual mapping (not yet bundled as Helm charts):
            </p>
            <CopyBlock
              label="Enterprise Migration Mapping (Reference)"
              code={`# Sensor layer:      Suricata DaemonSet (hostNetwork / mirror CNI)
# Message bus:       Managed Redis Cluster or NATS JetStream
# Graph context:     Neo4j Aura / Helm chart populated from K8s NetworkPolicies
# Remediation:       Generate NetworkPolicy YAML patches instead of raw iptables
# Safety gate:       Dry-run server-side apply + OPA/Gatekeeper validation
# Deployment:        ArgoCD / K8s API with RBAC-scoped ServiceAccount
# Audit trail:       MongoDB Atlas / OpenSearch SIEM export`}
            />
          </div>
        )}

        {activeTab === 'api' && (
          <CopyBlock
            label="Zero-Dependency Live Bridge (api_server.py)"
            code={`# Start the bridge next to your running SwarmSec stack:
source .venv/bin/activate
python api_server.py   # listens on http://localhost:8000

# Read-only JSON endpoints (CORS enabled):
GET /api/health          # MongoDB connectivity check
GET /api/stats           # Live counts, pass/fail, scenario breakdown
GET /api/incidents       # Recent incident records (?limit=50)
GET /api/detections      # Recent Suricata + LLM detections
GET /api/contexts        # Blast-radius context records
GET /api/topology        # Graph nodes & CAN_REACH edges`}
          />
        )}
      </div>

      {/* Production Readiness Checklist */}
      <div className="panel rounded-2xl p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
              Enterprise Production Readiness Checklist
            </h3>
          </div>
          <span className="font-mono text-xs text-emerald-300 tabular-nums">
            {completedCount} / {READINESS_ITEMS.length} verified
          </span>
        </div>
        <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all"
            style={{ width: `${(completedCount / READINESS_ITEMS.length) * 100}%` }}
          />
        </div>
        <div className="grid gap-2 md:grid-cols-2">
          {READINESS_ITEMS.map((item, idx) => (
            <label
              key={idx}
              className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition ${
                checked[idx]
                  ? 'border-emerald-500/30 bg-emerald-500/[0.06] text-emerald-100'
                  : 'border-slate-800 bg-black/30 text-slate-300 hover:border-slate-600'
              }`}
            >
              <input
                type="checkbox"
                checked={Boolean(checked[idx])}
                onChange={() => setChecked((c) => ({ ...c, [idx]: !c[idx] }))}
                className="mt-0.5 accent-emerald-400"
              />
              <span className="leading-relaxed">{item}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Mode Comparison */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="panel rounded-2xl p-5">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
            <Globe className="h-4 w-4 text-cyan-400" />
            Cloud Simulator Mode (Public Visitors)
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            Zero servers, zero setup cost, instant load. Runs the exact regex rules, Cypher
            blast-radius BFS, 3-gate sandbox verifier, and monitor/enforce sanitizer right in the
            browser — built for security evaluations, stakeholders, and teams anywhere.
          </p>
        </div>
        <div className="panel rounded-2xl p-5">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
            <Building2 className="h-4 w-4 text-emerald-400" />
            Self-Hosted Company Mode (Operators)
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            Deploy the 6 autonomous Python agents next to your Docker microservices, keep{' '}
            <code className="font-mono text-cyan-300">api_server.py</code> behind your internal VPN
            or reverse proxy, and inspect real-time MongoDB telemetry inside this exact UI.
          </p>
        </div>
      </div>
    </div>
  );
}
