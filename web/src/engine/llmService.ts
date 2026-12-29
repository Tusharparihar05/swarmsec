import type {
  CompanyKnowledgeItem,
  ContainerName,
  LlmConfig,
  LlmProviderId,
  ScenarioId,
  Severity,
  Verdict,
} from '../types/swarmsec';

export const PROVIDER_PRESETS: Record<
  LlmProviderId,
  { label: string; defaultModel: string; defaultUrl: string; placeholder: string; hint: string }
> = {
  none: {
    label: 'Offline Local Engine (No API Key)',
    defaultModel: 'deterministic-rules-v1',
    defaultUrl: '',
    placeholder: '',
    hint: 'Runs regex rules, BFS blast radius, 3-gate sandbox & context templates locally. Zero cost, zero external calls.',
  },
  openai: {
    label: 'OpenAI (ChatGPT API)',
    defaultModel: 'gpt-4o-mini',
    defaultUrl: 'https://api.openai.com/v1',
    placeholder: 'sk-proj-...',
    hint: 'Uses ChatGPT models for live alert triage AND context-aware remediation plans using your Company Memory.',
  },
  groq: {
    label: 'Groq (Ultra-Fast Free Tier)',
    defaultModel: 'llama-3.3-70b-versatile',
    defaultUrl: 'https://api.groq.com/openai/v1',
    placeholder: 'gsk_...',
    hint: 'Sub-second inference on Llama 3.3 70B. Free API keys available at console.groq.com.',
  },
  custom: {
    label: 'Custom OpenAI-Compatible (Ollama / Azure / vLLM)',
    defaultModel: 'llama3.1',
    defaultUrl: 'http://localhost:11434/v1',
    placeholder: 'optional-key',
    hint: 'Point at your own private enterprise model (Ollama, vLLM, OpenRouter, Together, or Azure proxy).',
  },
};

export const INITIAL_COMPANY_MEMORY: CompanyKnowledgeItem[] = [
  {
    id: 'MEM-001',
    title: 'Never delete production containers automatically',
    category: 'policy',
    scenario: 'all',
    content:
      'Isolate compromised workloads using docker network disconnect or iptables DROP instead of docker rm. Preserve container state for incident forensics.',
    preferredCommands: ['docker network disconnect docker_labnet <container>', 'docker inspect <container>'],
    source: 'preset',
    createdAt: '2026-11-27T08:00:00Z',
  },
  {
    id: 'MEM-002',
    title: 'Web-to-API rate limiting before full block',
    category: 'runbook',
    scenario: 'api_abuse',
    content:
      'For SQLi or XSS originating from customer-facing web nodes, prefer port 80 rate-limiting (10/min) followed by DROP and snapshot web logs so legitimate users see minimal disruption.',
    preferredCommands: [
      'iptables -A INPUT -s <src_ip> -p tcp --dport 80 -m limit --limit 10/min -j ACCEPT',
      'docker logs web',
    ],
    source: 'preset',
    createdAt: '2026-11-27T08:15:00Z',
  },
  {
    id: 'MEM-003',
    title: 'Reverse shell = immediate critical containment',
    category: 'policy',
    scenario: 'reverse_shell',
    content:
      'Outbound shell or C2 traffic on any internal app node triggers immediate OUTPUT DROP plus container pause for memory capture.',
    preferredCommands: ['iptables -A OUTPUT -s <src_ip> -j DROP', 'docker pause <container>'],
    source: 'preset',
    createdAt: '2026-11-27T08:30:00Z',
  },
  {
    id: 'MEM-004',
    title: 'Admin console is strictly isolated from web tier',
    category: 'asset',
    scenario: 'port_scan_lateral_movement',
    content:
      'The admin console handles privileged operations. Flag any attempt from web/api to scan internal management ports as High severity and preserve Neo4j isolation.',
    source: 'preset',
    createdAt: '2026-11-27T08:45:00Z',
  },
];

/** Retrieve relevant Company Memory items (RAG / in-context learning) */
export function retrieveCompanyMemory(
  memory: CompanyKnowledgeItem[],
  scenario: ScenarioId | null,
  signature: string,
): CompanyKnowledgeItem[] {
  const sigLower = signature.toLowerCase();
  const scored = memory.map((item) => {
    let score = 0;
    if (item.scenario === 'all') score += 2;
    if (scenario && item.scenario === scenario) score += 5;
    if (item.rating === 'approved') score += 3;
    const words = sigLower.split(/\W+/).filter((w) => w.length > 3);
    const hay = `${item.title} ${item.content}`.toLowerCase();
    for (const w of words) {
      if (hay.includes(w)) score += 1;
    }
    return { item, score };
  });

  return scored
    .filter((s) => s.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((s) => s.item);
}

function buildMemoryContextBlock(companyName: string, items: CompanyKnowledgeItem[]): string {
  if (!items.length) return '';
  const lines = items.map(
    (m, i) =>
      `${i + 1}. [${m.category.toUpperCase()}${m.rating ? `/${m.rating.toUpperCase()}` : ''}] ${m.title}: ${m.content}${
        m.preferredCommands?.length ? ` (Preferred: ${m.preferredCommands.join('; ')})` : ''
      }`,
  );
  return `\nCompany Security Knowledge & Learned Feedback for ${companyName || 'Organization'}:\n${lines.join('\n')}\n`;
}

export async function callLiveLlmDetection(params: {
  config: LlmConfig;
  signature: string;
  scenario: ScenarioId | null;
  srcIp: string;
  destIp: string;
  proto: string;
  memoryMatches: CompanyKnowledgeItem[];
}): Promise<{ verdict: Verdict; raw: string; providerLabel: string } | null> {
  const { config } = params;
  if (config.provider === 'none') return null;
  if (config.provider !== 'custom' && !config.apiKey.trim()) return null;

  const base = (config.baseUrl || PROVIDER_PRESETS[config.provider].defaultUrl).replace(/\/$/, '');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (config.apiKey.trim()) headers.Authorization = `Bearer ${config.apiKey.trim()}`;

  const prompt = `You are a senior SOC analyst reviewing a Suricata alert.
${buildMemoryContextBlock(config.companyName, params.memoryMatches)}
Alert:
- Signature: ${params.signature}
- Matched scenario: ${params.scenario ?? 'unmatched anomaly'}
- Source IP: ${params.srcIp}
- Destination IP: ${params.destIp}
- Protocol: ${params.proto}

Reply in EXACTLY this format:
VERDICT: <malicious|benign|uncertain>
REASON: <one concise sentence referencing company context if relevant>`;

  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: config.model || PROVIDER_PRESETS[config.provider].defaultModel,
        max_tokens: 140,
        temperature: 0.2,
        messages: [
          { role: 'system', content: 'You are an expert cloud security analyst. Be concise and accurate.' },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const raw: string = data?.choices?.[0]?.message?.content?.trim() ?? '';
    if (!raw) return null;
    const m = raw.match(/VERDICT:\s*(malicious|benign|uncertain)/i);
    return {
      verdict: (m ? m[1].toLowerCase() : 'uncertain') as Verdict,
      raw,
      providerLabel: `${PROVIDER_PRESETS[config.provider].label.split(' ')[0]} · ${config.model}`,
    };
  } catch {
    return null;
  }
}

export async function callLiveLlmRemediation(params: {
  config: LlmConfig;
  scenario: ScenarioId | null;
  srcContainer: ContainerName;
  srcIp: string;
  blastRadius: ContainerName[];
  signature: string;
  memoryMatches: CompanyKnowledgeItem[];
}): Promise<{
  description: string;
  commands: string[];
  severity: Severity;
  providerLabel: string;
} | null> {
  const { config } = params;
  if (config.provider === 'none') return null;
  if (config.provider !== 'custom' && !config.apiKey.trim()) return null;

  const base = (config.baseUrl || PROVIDER_PRESETS[config.provider].defaultUrl).replace(/\/$/, '');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (config.apiKey.trim()) headers.Authorization = `Bearer ${config.apiKey.trim()}`;

  const prompt = `You are a Docker cloud security responder generating safe, reversible fixes.
${buildMemoryContextBlock(config.companyName, params.memoryMatches)}
Incident:
- Scenario: ${params.scenario ?? 'unknown_anomaly'}
- Compromised container: ${params.srcContainer} (${params.srcIp})
- Blast radius: ${JSON.stringify(params.blastRadius)}
- Suricata signature: ${params.signature}

Rules:
- Only use safe tools: docker (network disconnect docker_labnet, pause, stop, inspect, logs), iptables, arp.
- NEVER use docker rm, rm -rf, mkfs, or -it flags.
- Reply ONLY with valid JSON:
{"description":"one sentence","commands":["cmd 1","cmd 2"],"severity":"critical|high|medium|low"}`;

  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: config.model || PROVIDER_PRESETS[config.provider].defaultModel,
        max_tokens: 260,
        temperature: 0.2,
        messages: [
          { role: 'system', content: 'Return ONLY valid JSON with keys description, commands, severity.' },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    let text: string = data?.choices?.[0]?.message?.content?.trim() ?? '';
    if (text.includes('```')) {
      const inner = text.split('```')[1] ?? '';
      text = inner.replace(/^json\s*/i, '').trim();
    }
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed.commands) || !parsed.commands.length) return null;
    const sev = (['critical', 'high', 'medium', 'low'].includes(parsed.severity)
      ? parsed.severity
      : 'high') as Severity;
    return {
      description: String(parsed.description ?? 'AI-generated containment plan'),
      commands: parsed.commands.map(String),
      severity: sev,
      providerLabel: `${PROVIDER_PRESETS[config.provider].label.split(' ')[0]} · ${config.model}`,
    };
  } catch {
    return null;
  }
}

/** Export approved company knowledge & feedback in OpenAI/Llama JSONL fine-tuning format */
export function buildFineTuningJsonl(
  companyName: string,
  memory: CompanyKnowledgeItem[],
): string {
  const examples = memory.map((item) => ({
    messages: [
      {
        role: 'system',
        content: `You are SwarmSec security responder trained on ${companyName || 'company'} policies and approved incident playbooks.`,
      },
      {
        role: 'user',
        content: `Scenario: ${item.scenario}. Category: ${item.category}. Incident/Policy: ${item.title}. How should SwarmSec respond?`,
      },
      {
        role: 'assistant',
        content: `${item.content}${
          item.preferredCommands?.length
            ? `\nCommands: ${JSON.stringify(item.preferredCommands)}`
            : ''
        }`,
      },
    ],
  }));
  return examples.map((e) => JSON.stringify(e)).join('\n');
}
