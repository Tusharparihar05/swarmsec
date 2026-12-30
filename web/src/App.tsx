import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  Brain,
  Command,
  Flame,
  HelpCircle,
  LayoutDashboard,
  Menu,
  Moon,
  Network,
  Play,
  Rocket,
  ScrollText,
  Shield,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import type {
  AgentStageId,
  AttackPreset,
  BusMessage,
  CompanyKnowledgeItem,
  ContainerName,
  DeployMode,
  IncidentRecord,
  LiveBackendConfig,
  LlmConfig,
  PageId,
  StageState,
} from './types/swarmsec';
import {
  ATTACK_PRESETS,
  CONTAINER_MAP,
  INITIAL_INCIDENTS,
  RECORDED_BASELINE,
} from './engine/swarmsecData';
import {
  classifyDeployment,
  classifyScenario,
  computeBlastRadius,
  getRuleMeta,
  simulateLlmVerdict,
  synthesizeContextFix,
  verifyCommandsInSandbox,
} from './engine/swarmsecEngine';
import {
  callLiveLlmDetection,
  callLiveLlmRemediation,
  INITIAL_COMPANY_MEMORY,
  PROVIDER_PRESETS,
  retrieveCompanyMemory,
} from './engine/llmService';
import { IncidentDrawer } from './components/IncidentDrawer';
import { OnboardingTour } from './components/OnboardingTour';
import { OverviewPage } from './pages/OverviewPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { TopologyPage } from './pages/TopologyPage';
import { PipelinePage } from './pages/PipelinePage';
import { IncidentsPage } from './pages/IncidentsPage';
import { MemoryPage } from './pages/MemoryPage';
import { AgentsPage } from './pages/AgentsPage';
import { EvaluationPage } from './pages/EvaluationPage';
import { DeployPage } from './pages/DeployPage';

const IDLE_STAGES: Record<AgentStageId, StageState> = {
  suricata: { id: 'suricata', status: 'idle' },
  detection: { id: 'detection', status: 'idle' },
  context: { id: 'context', status: 'idle' },
  remediation: { id: 'remediation', status: 'idle' },
  sandbox: { id: 'sandbox', status: 'idle' },
  deployment: { id: 'deployment', status: 'idle' },
  logger: { id: 'logger', status: 'idle' },
};

const NAV_ITEMS: Array<{ id: PageId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'simulator', label: 'Attack Lab', icon: Flame },
  { id: 'topology', label: 'Topology & Blast', icon: Network },
  { id: 'pipeline', label: 'Pipeline & Sandbox', icon: Terminal },
  { id: 'incidents', label: 'Incidents & Audit', icon: ScrollText },
  { id: 'memory', label: 'AI Brain & Memory', icon: Brain },
  { id: 'agents', label: 'Agents & Rules', icon: Bot },
  { id: 'evaluation', label: 'Evaluation', icon: BarChart3 },
  { id: 'deploy', label: 'Integrations & Deploy', icon: Rocket },
];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function App() {
  const [page, setPage] = useState<PageId>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('swarmsec_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [deployMode, setDeployMode] = useState<DeployMode>('monitor');
  const [selectedNode, setSelectedNode] = useState<ContainerName>('web');
  const [incidents, setIncidents] = useState<IncidentRecord[]>(() => {
    try {
      const raw = localStorage.getItem('swarmsec_incidents');
      if (raw) {
        const parsed = JSON.parse(raw) as IncidentRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore invalid storage
    }
    return INITIAL_INCIDENTS;
  });
  const [selectedIncident, setSelectedIncident] = useState<IncidentRecord | null>(null);
  const [stages, setStages] = useState<Record<AgentStageId, StageState>>(IDLE_STAGES);
  const [activePacketLabel, setActivePacketLabel] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [messages, setMessages] = useState<BusMessage[]>(() => {
    try {
      const raw = localStorage.getItem('swarmsec_messages');
      if (raw) {
        const parsed = JSON.parse(raw) as BusMessage[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore invalid storage
    }
    return [];
  });
  const [toast, setToast] = useState<{ title: string; detail: string; tone: 'cyan' | 'emerald' | 'rose' } | null>(null);
  const [utcTime, setUtcTime] = useState(() => new Date().toISOString().slice(11, 19));
  const [llmConfig, setLlmConfig] = useState<LlmConfig>(() => {
    try {
      const raw = sessionStorage.getItem('swarmsec_llm_config');
      if (raw) return JSON.parse(raw) as LlmConfig;
    } catch {
      // ignore invalid session storage
    }
    return {
      provider: 'none',
      apiKey: '',
      model: PROVIDER_PRESETS.none.defaultModel,
      baseUrl: '',
      companyName: 'Your Organization',
    };
  });
  const [memory, setMemory] = useState<CompanyKnowledgeItem[]>(() => {
    try {
      const raw = localStorage.getItem('swarmsec_company_memory');
      if (raw) return JSON.parse(raw) as CompanyKnowledgeItem[];
    } catch {
      // ignore invalid storage
    }
    return INITIAL_COMPANY_MEMORY;
  });
  const [backend, setBackend] = useState<LiveBackendConfig>({ url: '', connected: false });
  const [cloudDbSynced, setCloudDbSynced] = useState(false);

  // Sync shared incidents & Company Memory from Vercel MongoDB Atlas API on load
  useEffect(() => {
    let cancelled = false;
    async function syncFromAtlas() {
      try {
        const [incRes, memRes] = await Promise.all([
          fetch('/api/incidents'),
          fetch('/api/memory'),
        ]);
        if (!incRes.ok) return;
        const incData = await incRes.json();
        if (cancelled || !incData?.ok) return;

        setCloudDbSynced(true);

        if (Array.isArray(incData.items) && incData.items.length > 0) {
          setIncidents((prev) => {
            const byId = new Map<string, IncidentRecord>();
            // Baseline seeded records first
            for (const b of INITIAL_INCIDENTS) byId.set(b.id, b);
            // Any local live runs not yet synced
            for (const l of prev) byId.set(l.id, l);
            // Authoritative Atlas records override
            for (const remote of incData.items as IncidentRecord[]) byId.set(remote.id, remote);
            const merged = Array.from(byId.values()).sort(
              (a, b) => new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime(),
            );
            const maxNum = merged.reduce((m, item) => {
              const n = parseInt(item.id.replace(/\D+/g, ''), 10);
              return Number.isFinite(n) && n >= m ? n + 1 : m;
            }, 2041);
            nextIdRef.current = Math.max(nextIdRef.current, maxNum);
            return merged.slice(0, 150);
          });
        }

        if (incData.delta) {
          setSessionDelta(incData.delta);
        }

        if (memRes.ok) {
          const memData = await memRes.json();
          if (memData?.ok && Array.isArray(memData.items) && memData.items.length > 0) {
            setMemory((prev) => {
              const byId = new Map<string, CompanyKnowledgeItem>();
              for (const item of INITIAL_COMPANY_MEMORY) byId.set(item.id, item);
              for (const item of prev) byId.set(item.id, item);
              for (const remote of memData.items as CompanyKnowledgeItem[]) byId.set(remote.id, remote);
              return Array.from(byId.values()).sort(
                (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
              );
            });
          }
        }
      } catch {
        // Offline / local dev mode — continue cleanly with localStorage cache
      }
    }
    syncFromAtlas();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('swarmsec_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('swarmsec_company_memory', JSON.stringify(memory));
  }, [memory]);

  const isLiveLlm =
    llmConfig.provider !== 'none' &&
    (llmConfig.provider === 'custom' || Boolean(llmConfig.apiKey.trim()));

  const activeEngineLabel = isLiveLlm
    ? `Live ${PROVIDER_PRESETS[llmConfig.provider].label.split(' ')[0]} · ${llmConfig.model}`
    : 'Offline Deterministic Engine';

  // Counters above recorded baseline for live session deltas
  const [sessionDelta, setSessionDelta] = useState<{
    detections: number;
    contexts: number;
    remediations: number;
    verified: number;
    incidents: number;
    passed: number;
    failed: number;
    autoRemediated: number;
    escalated: number;
  }>(() => {
    try {
      const raw = localStorage.getItem('swarmsec_session_delta');
      if (raw) return JSON.parse(raw) as {
        detections: number;
        contexts: number;
        remediations: number;
        verified: number;
        incidents: number;
        passed: number;
        failed: number;
        autoRemediated: number;
        escalated: number;
      };
    } catch {
      // ignore invalid storage
    }
    return {
      detections: 0,
      contexts: 0,
      remediations: 0,
      verified: 0,
      incidents: 0,
      passed: 0,
      failed: 0,
      autoRemediated: 0,
      escalated: 0,
    };
  });

  const nextIdRef = useRef(
    incidents.reduce((max, inc) => {
      const num = parseInt(inc.id.replace(/\D+/g, ''), 10);
      return Number.isFinite(num) && num >= max ? num + 1 : max;
    }, 2041),
  );

  useEffect(() => {
    try {
      localStorage.setItem('swarmsec_incidents', JSON.stringify(incidents.slice(0, 100)));
    } catch {
      // ignore storage quota errors
    }
  }, [incidents]);

  useEffect(() => {
    try {
      localStorage.setItem('swarmsec_messages', JSON.stringify(messages.slice(0, 80)));
    } catch {
      // ignore storage quota errors
    }
  }, [messages]);

  useEffect(() => {
    try {
      localStorage.setItem('swarmsec_session_delta', JSON.stringify(sessionDelta));
    } catch {
      // ignore storage quota errors
    }
  }, [sessionDelta]);

  useEffect(() => {
    const id = setInterval(() => setUtcTime(new Date().toISOString().slice(11, 19)), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === 'Escape') {
        setPaletteOpen(false);
        setSelectedIncident(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const showToast = useCallback((title: string, detail: string, tone: 'cyan' | 'emerald' | 'rose' = 'cyan') => {
    setToast({ title, detail, tone });
    setTimeout(() => setToast(null), 3800);
  }, []);

  const pushMessage = useCallback(
    (
      channel: BusMessage['channel'],
      publisher: string,
      subscribers: string[],
      payload: Record<string, unknown>,
    ) => {
      setMessages((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date().toISOString(),
          channel,
          publisher,
          subscribers,
          payload,
        },
        ...prev,
      ].slice(0, 80));
    },
    [],
  );

  const runPipeline = useCallback(
    async (input: {
      signature: string;
      srcContainer: ContainerName;
      destContainer: ContainerName;
      proto: string;
      sid: number;
      simulateBadFix?: boolean;
      burstFlood?: boolean;
    }) => {
      if (isRunning) return;
      setIsRunning(true);
      setSelectedNode(input.srcContainer);

      const srcIp = CONTAINER_MAP[input.srcContainer].ip.startsWith('shared')
        ? '172.18.0.2'
        : CONTAINER_MAP[input.srcContainer].ip;
      const destIp = CONTAINER_MAP[input.destContainer].ip.startsWith('shared')
        ? '172.18.0.4'
        : CONTAINER_MAP[input.destContainer].ip;

      const incidentId = `INC-${nextIdRef.current++}`;
      const startNow = new Date().toISOString();

      // Reset stages
      setStages({
        suricata: { id: 'suricata', status: 'active' },
        detection: { id: 'detection', status: 'idle' },
        context: { id: 'context', status: 'idle' },
        remediation: { id: 'remediation', status: 'idle' },
        sandbox: { id: 'sandbox', status: 'idle' },
        deployment: { id: 'deployment', status: 'idle' },
        logger: { id: 'logger', status: 'idle' },
      });

      const scenario = classifyScenario(input.signature);
      const ruleMeta = getRuleMeta(scenario);
      const burstCount = input.burstFlood
        ? 25
        : scenario
          ? Math.max(ruleMeta.minCount, 1)
          : 1;

      const suricataMs = 82 + Math.floor(Math.random() * 48);
      setActivePacketLabel(
        input.burstFlood
          ? `Burst flood: 25× SID ${input.sid} → dedup active`
          : `EVE alert: SID ${input.sid}`,
      );
      pushMessage('suricata:eve.json', 'Suricata IDS', ['Detection Agent'], {
        timestamp: startNow,
        event_type: 'alert',
        src_ip: srcIp,
        dest_ip: destIp,
        proto: input.proto,
        burst_events: burstCount,
        alert: { signature_id: input.sid, signature: input.signature },
      });
      await sleep(340);

      // Stage 2: Detection
      setStages((s) => ({
        ...s,
        suricata: { id: 'suricata', status: 'done', latencyMs: suricataMs },
        detection: { id: 'detection', status: 'active' },
      }));

      let llmVerdict: string | null = null;
      let verdictLabel: IncidentRecord['verdict_label'] = 'rule_confirmed';
      let detectionMs = 34 + Math.floor(Math.random() * 28);
      const memoryMatches = retrieveCompanyMemory(memory, scenario, input.signature);
      let llmProviderUsed = 'Local Deterministic Engine';

      if (!scenario) {
        setActivePacketLabel(
          isLiveLlm
            ? `Layer 1 unmatched → Live ${llmConfig.model} + ${memoryMatches.length} memories`
            : 'Layer 1 unmatched → Local reasoning engine',
        );
        const t0 = performance.now();
        const liveResult = isLiveLlm
          ? await callLiveLlmDetection({
              config: llmConfig,
              signature: input.signature,
              scenario,
              srcIp,
              destIp,
              proto: input.proto,
              memoryMatches,
            })
          : null;
        if (liveResult) {
          llmVerdict = liveResult.raw;
          verdictLabel = liveResult.verdict;
          llmProviderUsed = liveResult.providerLabel;
        } else {
          const resolved = simulateLlmVerdict(input.signature, srcIp, destIp);
          llmVerdict = resolved.raw;
          verdictLabel = resolved.verdict;
        }
        detectionMs = Math.max(Math.round(performance.now() - t0), 310);
      } else {
        setActivePacketLabel(
          input.burstFlood
            ? `30s dedup collapsed ${burstCount} alerts → 1 incident`
            : `Layer 1 confirmed: ${scenario} (${memoryMatches.length} memories matched)`,
        );
      }

      const ruleResult = {
        scenario,
        recent_count: burstCount,
        window_seconds: ruleMeta.windowSeconds,
        min_count: ruleMeta.minCount,
        threshold_met: Boolean(scenario),
        needs_llm_review: !scenario,
        deduplicated: Boolean(input.burstFlood),
      };

      pushMessage('swarmsec:detections', 'Detection Agent', ['Graph Context Agent', 'Mongo Logger'], {
        timestamp: startNow,
        src_ip: srcIp,
        dest_ip: destIp,
        signature: input.signature,
        rule_result: ruleResult,
        llm_verdict: llmVerdict,
      });
      await sleep(420);

      // Stage 3: Graph Context
      const contextMs = 128 + Math.floor(Math.random() * 62);
      setStages((s) => ({
        ...s,
        detection: { id: 'detection', status: 'done', latencyMs: detectionMs },
        context: { id: 'context', status: 'active' },
      }));
      const { blastRadius, paths, cypher } = computeBlastRadius(input.srcContainer);
      setActivePacketLabel(
        `Neo4j blast radius: ${blastRadius.length ? blastRadius.join(', ') : 'isolated node'}`,
      );
      pushMessage('swarmsec:context', 'Graph Context Agent', ['Remediation Agent', 'Mongo Logger'], {
        src_ip: srcIp,
        src_container: input.srcContainer,
        blast_radius: blastRadius,
        scenario,
        signature: input.signature,
        cypher,
      });
      await sleep(420);

      // Stage 4: Remediation (uses live LLM + RAG memory when key configured!)
      const remT0 = performance.now();
      setStages((s) => ({
        ...s,
        context: { id: 'context', status: 'done', latencyMs: contextMs },
        remediation: { id: 'remediation', status: 'active' },
      }));

      let fix: {
        description: string;
        commands: string[];
        severity: IncidentRecord['severity'];
        source: 'llm' | 'template' | 'fallback';
      };

      if (!input.simulateBadFix && isLiveLlm) {
        setActivePacketLabel(`Calling ${llmConfig.model} with ${memoryMatches.length} company memories...`);
        const liveFix = await callLiveLlmRemediation({
          config: llmConfig,
          scenario,
          srcContainer: input.srcContainer,
          srcIp,
          blastRadius,
          signature: input.signature,
          memoryMatches,
        });
        if (liveFix) {
          fix = {
            description: liveFix.description,
            commands: liveFix.commands,
            severity: liveFix.severity,
            source: 'llm',
          };
          llmProviderUsed = liveFix.providerLabel;
        } else {
          fix = synthesizeContextFix({
            scenario,
            srcContainer: input.srcContainer,
            srcIp,
            blastRadius,
            signature: input.signature,
            simulateBadFix: input.simulateBadFix,
          });
          llmProviderUsed = 'Local Fallback (API unavailable)';
        }
      } else {
        fix = synthesizeContextFix({
          scenario,
          srcContainer: input.srcContainer,
          srcIp,
          blastRadius,
          signature: input.signature,
          simulateBadFix: input.simulateBadFix,
        });
      }
      const remediationMs = Math.max(Math.round(performance.now() - remT0), 680 + Math.floor(Math.random() * 240));
      setActivePacketLabel(`Proposed fix (${fix.source}): ${fix.commands.length} commands`);
      pushMessage('swarmsec:remediation', 'Remediation Agent', ['Sandbox Agent', 'Mongo Logger'], {
        description: fix.description,
        commands: fix.commands,
        severity: fix.severity,
        target_container: input.srcContainer,
        source: fix.source,
      });
      await sleep(440);

      // Stage 5: Sandbox
      const sandboxMs = 820 + Math.floor(Math.random() * 440);
      setStages((s) => ({
        ...s,
        remediation: { id: 'remediation', status: 'done', latencyMs: remediationMs },
        sandbox: { id: 'sandbox', status: 'active' },
      }));
      const sandbox = verifyCommandsInSandbox(fix.commands);
      setActivePacketLabel(
        sandbox.status === 'pass'
          ? 'Sandbox PASSED (3/3 gates)'
          : `Sandbox BLOCKED: ${sandbox.reason}`,
      );
      pushMessage('swarmsec:verified', 'Sandbox Agent', ['Deployment Agent', 'Mongo Logger'], {
        status: sandbox.status,
        reason: sandbox.reason,
        test_results: sandbox.results,
      });
      await sleep(460);

      // Stage 6: Deployment
      const deployMs = sandbox.status === 'pass' ? 120 + Math.floor(Math.random() * 75) : 38;
      setStages((s) => ({
        ...s,
        sandbox: {
          id: 'sandbox',
          status: sandbox.status === 'pass' ? 'done' : 'blocked',
          latencyMs: sandboxMs,
        },
        deployment: { id: 'deployment', status: 'active' },
      }));

      const deployResults =
        sandbox.status === 'pass'
          ? classifyDeployment(fix.commands, deployMode, input.srcContainer)
          : [];

      await sleep(340);

      const totalLatency = suricataMs + detectionMs + contextMs + remediationMs + sandboxMs + deployMs;

      const record: IncidentRecord = {
        id: incidentId,
        logged_at: new Date().toISOString(),
        type: sandbox.status === 'pass' ? 'auto_remediated' : 'escalated',
        deploy_mode: deployMode,
        scenario,
        src_container: input.srcContainer,
        dest_container: input.destContainer,
        src_ip: srcIp,
        dest_ip: destIp,
        signature: input.signature,
        sid: input.sid,
        proto: input.proto,
        severity: fix.severity,
        remediation_source: fix.source,
        description: fix.description,
        commands: fix.commands,
        blast_radius: blastRadius,
        attack_paths: paths,
        rule_result: ruleResult,
        llm_verdict: llmVerdict,
        verdict_label: verdictLabel,
        sandbox_status: sandbox.status,
        sandbox_reason: sandbox.reason,
        sandbox_results: sandbox.results,
        deploy_results: deployResults,
        escalation_note:
          sandbox.status === 'fail'
            ? 'Automated fix failed sandbox verification. Manual intervention required.'
            : undefined,
        stage_latencies_ms: {
          suricata: suricataMs,
          detection: detectionMs,
          context: contextMs,
          remediation: remediationMs,
          sandbox: sandboxMs,
          deployment: deployMs,
        },
        total_latency_ms: totalLatency,
        is_live_run: true,
        llm_provider_used: llmProviderUsed,
        memory_matches: memoryMatches,
        feedback: null,
      };

      pushMessage('mongodb:incidents', 'Deployment Agent', ['MongoDB swarmsec.incidents'], {
        id: record.id,
        type: record.type,
        deploy_mode: record.deploy_mode,
        total_latency_ms: totalLatency,
        commands: record.commands,
      });

      setStages((s) => ({
        ...s,
        deployment: {
          id: 'deployment',
          status: sandbox.status === 'pass' ? 'done' : 'blocked',
          latencyMs: deployMs,
        },
        logger: { id: 'logger', status: 'done', latencyMs: 18 },
      }));

      setIncidents((prev) => [record, ...prev]);

      // Persist incident to shared MongoDB Atlas (all devices see it)
      fetch('/api/incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
      })
        .then((res) => {
          if (res.ok) setCloudDbSynced(true);
        })
        .catch(() => {
          // Offline / local fallback remains in localStorage
        });
      setSessionDelta((d) => ({
        detections: d.detections + (input.burstFlood ? 25 : Math.max(ruleMeta.minCount, 1)),
        contexts: d.contexts + 1,
        remediations: d.remediations + 1,
        verified: d.verified + 1,
        incidents: d.incidents + 1,
        passed: d.passed + (sandbox.status === 'pass' ? 1 : 0),
        failed: d.failed + (sandbox.status === 'fail' ? 1 : 0),
        autoRemediated: d.autoRemediated + (sandbox.status === 'pass' ? 1 : 0),
        escalated: d.escalated + (sandbox.status === 'fail' ? 1 : 0),
      }));

      setActivePacketLabel(
        sandbox.status === 'pass'
          ? `${record.id} contained in ${(totalLatency / 1000).toFixed(2)}s`
          : `${record.id} blocked by sandbox & escalated`,
      );

      showToast(
        sandbox.status === 'pass'
          ? `${record.id} Auto-Remediated`
          : `${record.id} Blocked & Escalated`,
        sandbox.status === 'pass'
          ? `${input.signature} contained in ${(totalLatency / 1000).toFixed(2)}s (${deployMode} mode)`
          : sandbox.reason,
        sandbox.status === 'pass' ? 'emerald' : 'rose',
      );

      setIsRunning(false);
    },
    [deployMode, isLiveLlm, isRunning, llmConfig, memory, pushMessage, showToast],
  );

  const handleLaunchPreset = useCallback(
    (preset: AttackPreset, options?: { simulateBadFix?: boolean; burstFlood?: boolean }) => {
      runPipeline({
        signature: preset.signature,
        srcContainer: preset.srcContainer,
        destContainer: preset.destContainer,
        proto: preset.proto,
        sid: preset.sid,
        simulateBadFix: options?.simulateBadFix,
        burstFlood: options?.burstFlood,
      });
    },
    [runPipeline],
  );

  const handleLaunchCustom = useCallback(
    (input: {
      signature: string;
      srcContainer: ContainerName;
      destContainer: ContainerName;
      proto: string;
      simulateBadFix: boolean;
    }) => {
      runPipeline({ ...input, sid: 1999999 });
    },
    [runPipeline],
  );

  const handleConnectBackend = async (url: string) => {
    try {
      const res = await fetch(`${url}/api/stats`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const stats = await res.json();
      setBackend({
        url,
        connected: true,
        lastChecked: new Date().toLocaleTimeString(),
        stats,
      });
      showToast('Live Lab Connected', `Synced stats from ${url}`, 'emerald');
    } catch {
      setBackend({
        url,
        connected: false,
        lastChecked: new Date().toLocaleTimeString(),
      });
      showToast('Backend Unreachable', 'Staying in standalone Cloud Simulator Mode.', 'rose');
    }
  };

  const handleSaveLlmConfig = (cfg: LlmConfig) => {
    setLlmConfig(cfg);
    sessionStorage.setItem('swarmsec_llm_config', JSON.stringify(cfg));
    const live = cfg.provider !== 'none' && (cfg.provider === 'custom' || Boolean(cfg.apiKey.trim()));
    showToast(
      live ? 'Live LLM Connected' : 'Offline Engine Active',
      live
        ? `Using ${PROVIDER_PRESETS[cfg.provider].label} (${cfg.model}) with Company Memory.`
        : 'Solutions generated deterministically from local rules & templates.',
      live ? 'emerald' : 'cyan',
    );
  };

  const handleAddMemory = (item: Omit<CompanyKnowledgeItem, 'id' | 'createdAt' | 'source'>) => {
    const entry: CompanyKnowledgeItem = {
      ...item,
      id: `MEM-${String(memory.length + 1).padStart(3, '0')}`,
      source: 'manual',
      createdAt: new Date().toISOString(),
    };
    setMemory((prev) => [entry, ...prev]);
    fetch('/api/memory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    }).catch(() => {});
    showToast('Added to Company Memory', `"${entry.title}" will guide future AI responses.`, 'emerald');
  };

  const handleDeleteMemory = (id: string) => {
    setMemory((prev) => prev.filter((m) => m.id !== id));
    fetch(`/api/memory?id=${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
    showToast('Memory Removed', `Entry ${id} deleted.`, 'cyan');
  };

  const handleIncidentFeedback = (inc: IncidentRecord, rating: 'approved' | 'rejected') => {
    setIncidents((prev) => prev.map((x) => (x.id === inc.id ? { ...x, feedback: rating } : x)));
    setSelectedIncident((prev) => (prev && prev.id === inc.id ? { ...prev, feedback: rating } : prev));
    fetch('/api/incidents', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: inc.id, feedback: rating }),
    }).catch(() => {});
    if (rating === 'approved') {
      const lesson: CompanyKnowledgeItem = {
        id: `MEM-${Date.now().toString().slice(-4)}`,
        title: `Approved playbook: ${inc.signature}`,
        category: 'feedback',
        scenario: inc.scenario ?? 'all',
        content: `Approved response for ${inc.src_container} (${inc.severity}): ${inc.description}`,
        preferredCommands: inc.commands,
        source: 'incident_feedback',
        rating: 'approved',
        createdAt: new Date().toISOString(),
      };
      setMemory((prev) => [lesson, ...prev]);
      fetch('/api/memory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lesson),
      }).catch(() => {});
      showToast('Learned from Feedback', `${inc.id} saved into Company Memory (synced to Atlas).`, 'emerald');
    } else {
      showToast('Incident Flagged', `Marked ${inc.id} as needing review in AI Brain.`, 'rose');
    }
  };

  const handleResetLab = () => {
    setIncidents(INITIAL_INCIDENTS);
    setMessages([]);
    setStages(IDLE_STAGES);
    setActivePacketLabel(null);
    nextIdRef.current = 2041;
    setSessionDelta({
      detections: 0,
      contexts: 0,
      remediations: 0,
      verified: 0,
      incidents: 0,
      passed: 0,
      failed: 0,
      autoRemediated: 0,
      escalated: 0,
    });
    localStorage.removeItem('swarmsec_incidents');
    localStorage.removeItem('swarmsec_messages');
    localStorage.removeItem('swarmsec_session_delta');
    showToast('Lab Reset', 'Restored recorded evaluation baseline.', 'cyan');
  };

  const totalStats = useMemo(() => {
    const base = backend.connected && backend.stats ? backend.stats : {
      total_detections: RECORDED_BASELINE.total_detections,
      total_contexts: RECORDED_BASELINE.total_contexts,
      total_remediations: RECORDED_BASELINE.total_remediations,
      total_verified: RECORDED_BASELINE.total_verified,
      total_incidents: RECORDED_BASELINE.total_incidents,
      passed: RECORDED_BASELINE.sandbox_passed,
      failed: RECORDED_BASELINE.sandbox_failed,
      auto_remediated: RECORDED_BASELINE.auto_remediated,
      escalated: RECORDED_BASELINE.escalated,
    };
    const avgLatencyMs =
      incidents.length > 0
        ? Math.round(incidents.reduce((sum, i) => sum + i.total_latency_ms, 0) / incidents.length)
        : 2200;

    return {
      detections: base.total_detections + sessionDelta.detections,
      contexts: base.total_contexts + sessionDelta.contexts,
      remediations: base.total_remediations + sessionDelta.remediations,
      verified: base.total_verified + sessionDelta.verified,
      incidents: base.total_incidents + sessionDelta.incidents,
      passed: base.passed + sessionDelta.passed,
      failed: base.failed + sessionDelta.failed,
      autoRemediated: base.auto_remediated + sessionDelta.autoRemediated,
      escalated: base.escalated + sessionDelta.escalated,
      avgLatencyMs,
    };
  }, [backend, incidents, sessionDelta]);

  const navigate = (next: PageId) => {
    setPage(next);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className={`min-h-screen bg-tactical-grid transition-colors ${
        theme === 'light' ? 'theme-light text-slate-900' : 'text-slate-100'
      }`}
      style={{ backgroundColor: 'var(--canvas)' }}
    >
      <div className="flex min-h-screen">
        {/* Mobile backdrop */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/45 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-800/80 backdrop-blur-md transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
          style={{ backgroundColor: 'var(--surface)' }}
        >
          {/* Brand */}
          <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
            <button onClick={() => navigate('overview')} className="flex items-center gap-2.5 text-left">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-500/12 text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.18)]">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <div className="font-[family-name:var(--font-display)] text-base font-bold leading-tight text-white">
                  SwarmSec
                </div>
                <div className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-cyan-400">
                  Command v2.0
                </div>
              </div>
            </button>
            <button
              className="rounded-lg p-1 text-slate-400 hover:text-white lg:hidden"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Nav */}
          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                    active
                      ? 'border border-cyan-500/35 bg-cyan-500/12 text-white shadow-[inset_0_0_16px_rgba(34,211,238,0.08)]'
                      : 'border border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-cyan-400' : 'text-slate-500'}`} />
                  <span className="truncate">{item.label}</span>
                  {item.id === 'incidents' && (
                    <span className="ml-auto rounded-full bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300 tabular-nums">
                      {incidents.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Footer status */}
          <div className="border-t border-slate-800/80 p-4">
            <div className="rounded-xl border border-slate-800 bg-black/40 p-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-mono text-slate-300">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      backend.connected || cloudDbSynced
                        ? 'bg-emerald-400 shadow-[0_0_8px_#10b981]'
                        : 'bg-cyan-400'
                    }`}
                  />
                  {backend.connected
                    ? 'Live Lab'
                    : cloudDbSynced
                      ? 'Atlas DB'
                      : 'Local Cache'}
                </span>
                <span className="font-mono text-[10px] text-slate-500">{utcTime}Z</span>
              </div>
              <div className="mt-2 text-[10.5px] leading-snug text-slate-500">
                Open-source multi-agent container security platform
              </div>
            </div>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Command Bar */}
          <header
            className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-800/80 px-4 py-3 backdrop-blur-md sm:px-6"
            style={{ backgroundColor: theme === 'light' ? 'rgba(255,255,255,0.9)' : 'rgba(8,12,19,0.88)' }}
          >
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg border border-slate-700/80 p-1.5 text-slate-300 lg:hidden"
                aria-label="Open sidebar"
              >
                <Menu className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPaletteOpen(true)}
                className="hidden items-center gap-2 rounded-lg border border-slate-700/80 bg-black/40 px-3 py-1.5 text-xs text-slate-400 transition hover:border-cyan-500/45 hover:text-slate-200 sm:inline-flex"
              >
                <Command className="h-3.5 w-3.5" />
                <span>Quick launch attack or jump...</span>
                <kbd className="ml-2 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px]">
                  ⌘K
                </kbd>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-black/40 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-cyan-500/45 hover:text-white"
                title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
                aria-label="Toggle theme"
              >
                {theme === 'light' ? (
                  <Moon className="h-3.5 w-3.5 text-slate-600" />
                ) : (
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                )}
              </button>

              <button
                onClick={() => setTourOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-black/40 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-cyan-500/45 hover:text-white"
                title="Start interactive product tour"
              >
                <HelpCircle className="h-3.5 w-3.5 text-cyan-400" />
                <span className="hidden sm:inline">Tour</span>
              </button>

              {/* Monitor / Enforce mode switch */}
              <div className="inline-flex items-center rounded-lg border border-slate-700/80 bg-black/50 p-0.5 font-mono text-[10px]">
                <button
                  onClick={() => setDeployMode('monitor')}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    deployMode === 'monitor'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'text-slate-500 hover:text-slate-200'
                  }`}
                >
                  MONITOR
                </button>
                <button
                  onClick={() => setDeployMode('enforce')}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    deployMode === 'enforce'
                      ? 'bg-rose-500/25 text-rose-300'
                      : 'text-slate-500 hover:text-slate-200'
                  }`}
                >
                  ENFORCE
                </button>
              </div>

              <button
                onClick={() => navigate('simulator')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-300"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span className="hidden sm:inline">Attack Lab</span>
              </button>
            </div>
          </header>

          {/* Content */}
          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {page === 'overview' && (
              <OverviewPage
                incidents={incidents}
                stages={stages}
                activePacketLabel={activePacketLabel}
                isRunning={isRunning}
                deployMode={deployMode}
                onLaunchPreset={handleLaunchPreset}
                onNavigate={navigate}
                onSelectIncident={setSelectedIncident}
                onStartTour={() => setTourOpen(true)}
                totalStats={totalStats}
              />
            )}
            {page === 'simulator' && (
              <SimulatorPage
                stages={stages}
                activePacketLabel={activePacketLabel}
                isRunning={isRunning}
                deployMode={deployMode}
                activeEngineLabel={activeEngineLabel}
                isLiveLlm={isLiveLlm}
                onLaunchPreset={handleLaunchPreset}
                onLaunchCustom={handleLaunchCustom}
                onSelectIncident={setSelectedIncident}
                onOpenMemory={() => navigate('memory')}
                lastIncident={incidents[0] ?? null}
              />
            )}
            {page === 'topology' && (
              <TopologyPage
                selectedNode={selectedNode}
                onSelectNode={setSelectedNode}
                onSimulateFromNode={(node) => {
                  const dest: ContainerName =
                    node === 'web' ? 'api' : node === 'api' ? 'db' : 'api';
                  runPipeline({
                    signature:
                      node === 'api'
                        ? 'Possible Reverse Shell Detected'
                        : 'Possible TCP SYN Scan Detected',
                    srcContainer: node,
                    destContainer: dest,
                    proto: 'TCP',
                    sid: node === 'api' ? 1000005 : 1000002,
                  });
                  navigate('simulator');
                }}
              />
            )}
            {page === 'pipeline' && (
              <PipelinePage
                stages={stages}
                activePacketLabel={activePacketLabel}
                messages={messages}
                deployMode={deployMode}
                onClearMessages={() => setMessages([])}
              />
            )}
            {page === 'incidents' && (
              <IncidentsPage
                incidents={incidents}
                onSelectIncident={setSelectedIncident}
                onResetLab={handleResetLab}
              />
            )}
            {page === 'memory' && (
              <MemoryPage
                llmConfig={llmConfig}
                onSaveLlmConfig={handleSaveLlmConfig}
                memory={memory}
                onAddMemory={handleAddMemory}
                onDeleteMemory={handleDeleteMemory}
              />
            )}
            {page === 'agents' && <AgentsPage />}
            {page === 'evaluation' && <EvaluationPage totalStats={totalStats} />}
            {page === 'deploy' && (
              <DeployPage
                activeEngineLabel={activeEngineLabel}
                isLiveLlm={isLiveLlm}
                onOpenMemory={() => navigate('memory')}
                backend={backend}
                onConnectBackend={handleConnectBackend}
              />
            )}
          </main>
        </div>
      </div>

      {/* Incident Forensic Drawer */}
      <IncidentDrawer
        incident={selectedIncident}
        onClose={() => setSelectedIncident(null)}
        onFeedback={handleIncidentFeedback}
      />

      {/* Guided Onboarding Tour */}
      <OnboardingTour
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        onNavigate={navigate}
      />

      {/* Command Palette (⌘K) */}
      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-24 backdrop-blur-xs"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            className="animate-enter w-full max-w-lg overflow-hidden rounded-2xl border border-slate-700 shadow-2xl"
            style={{ backgroundColor: 'var(--surface)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-cyan-300">
                Quick Command Palette
              </span>
              <button
                onClick={() => setPaletteOpen(false)}
                className="text-slate-500 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto p-2">
              <div className="px-2.5 py-1.5 font-mono text-[10px] uppercase text-slate-500">
                Fire Attack Scenario
              </div>
              {ATTACK_PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setPaletteOpen(false);
                    navigate('simulator');
                    handleLaunchPreset(p);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs text-slate-200 transition hover:bg-cyan-500/12 hover:text-white"
                >
                  <span className="inline-flex items-center gap-2">
                    <Flame className="h-3.5 w-3.5 text-amber-400" />
                    {p.title}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">SID {p.sid}</span>
                </button>
              ))}
              <div className="mt-2 px-2.5 py-1.5 font-mono text-[10px] uppercase text-slate-500">
                Jump to View
              </div>
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setPaletteOpen(false);
                      navigate(item.id);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
                  >
                    <Icon className="h-3.5 w-3.5 text-cyan-400" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-16 right-5 z-50 flex max-w-sm items-start gap-3 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-md animate-enter ${
            toast.tone === 'emerald'
              ? theme === 'light'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-emerald-500/40 bg-[#071915]/95 text-emerald-100'
              : toast.tone === 'rose'
                ? theme === 'light'
                  ? 'border-rose-300 bg-rose-50 text-rose-900'
                  : 'border-rose-500/45 bg-[#1e0910]/95 text-rose-100'
                : theme === 'light'
                  ? 'border-sky-300 bg-sky-50 text-sky-900'
                  : 'border-cyan-500/40 bg-[#081521]/95 text-cyan-100'
          }`}
        >
          <Activity className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="text-xs">
            <div className="font-semibold">{toast.title}</div>
            <div className="mt-0.5 opacity-85">{toast.detail}</div>
          </div>
        </div>
      )}
    </div>
  );
}
