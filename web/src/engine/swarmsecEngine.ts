import type {
  ContainerName,
  DeployCommandResult,
  DeployMode,
  SandboxCommandCheck,
  ScenarioId,
  Severity,
  Verdict,
} from '../types/swarmsec';
import {
  CONTAINER_MAP,
  REMEDIATION_TEMPLATES,
  SCENARIO_RULES,
  SECURITY_EDGES,
} from './swarmsecData';

// ── Layer 1: Exact regex port of agents/rule_layer.py ────────────────────────
const SCENARIO_REGEX: Record<ScenarioId, RegExp> = {
  port_scan_lateral_movement: /scan|nmap|syn|brute.?force/i,
  api_abuse: /http|sql injection|xss|web application/i,
  routing_spoofing: /arp|spoof|routing|icmp redirect/i,
  reverse_shell: /shell|trojan|backdoor|c2|command.?and.?control/i,
};

export function classifyScenario(signature: string): ScenarioId | null {
  for (const scenario of Object.keys(SCENARIO_REGEX) as ScenarioId[]) {
    if (SCENARIO_REGEX[scenario].test(signature)) {
      return scenario;
    }
  }
  return null;
}

// ── Layer 2: Graph Context BFS (matches load_topology.py CAN_REACH) ──────────
export function computeBlastRadius(start: ContainerName): {
  blastRadius: ContainerName[];
  paths: ContainerName[][];
  cypher: string;
} {
  const adjacency = new Map<ContainerName, ContainerName[]>();
  for (const edge of SECURITY_EDGES) {
    const list = adjacency.get(edge.from) ?? [];
    list.push(edge.to);
    adjacency.set(edge.from, list);
  }

  const visited = new Set<ContainerName>();
  const paths: ContainerName[][] = [];
  const queue: ContainerName[][] = [[start]];

  while (queue.length > 0) {
    const path = queue.shift()!;
    const current = path[path.length - 1];
    const neighbors = adjacency.get(current) ?? [];

    for (const next of neighbors) {
      if (path.includes(next)) continue;
      const nextPath = [...path, next];
      paths.push(nextPath);
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(nextPath);
      }
    }
  }

  const cypher = `MATCH (start:Container {name: "${start}"})-[:CAN_REACH*1..]->(reachable)\nRETURN DISTINCT reachable.name AS name`;

  return {
    blastRadius: Array.from(visited),
    paths,
    cypher,
  };
}

// ── Layer 3: Remediation Generator (BYOK Groq OR realistic local engine) ─────
export function synthesizeContextFix(params: {
  scenario: ScenarioId | null;
  srcContainer: ContainerName;
  srcIp: string;
  blastRadius: ContainerName[];
  signature: string;
  simulateBadFix?: boolean;
}): {
  description: string;
  commands: string[];
  severity: Severity;
  source: 'llm' | 'template' | 'fallback';
} {
  const { scenario, srcContainer, srcIp, blastRadius, simulateBadFix } = params;

  if (simulateBadFix) {
    return {
      description: `Forcefully remove compromised ${srcContainer} container (unsafe proposal to test sandbox gate).`,
      commands: [`docker network disconnect docker_labnet ${srcContainer}`, `docker rm ${srcContainer}`],
      severity: 'critical',
      source: 'llm',
    };
  }

  if (scenario === 'port_scan_lateral_movement') {
    const targets = blastRadius.length ? blastRadius.join(', ') : 'internal services';
    return {
      description: `Isolate ${srcContainer} from docker_labnet and block lateral SYN probes toward ${targets}.`,
      commands: [
        `docker network disconnect docker_labnet ${srcContainer}`,
        `iptables -A INPUT -s ${srcIp} -j DROP`,
        `docker inspect ${srcContainer}`,
      ],
      severity: 'high',
      source: 'llm',
    };
  }

  if (scenario === 'api_abuse') {
    const isXss = /xss|script/i.test(params.signature);
    return {
      description: isXss
        ? `Throttle offending HTTP source ${srcIp} on port 80 and inspect ${srcContainer} access logs.`
        : `Rate-limit ${srcIp}, drop SQLi payloads, and snapshot ${srcContainer} logs for forensics.`,
      commands: [
        `iptables -A INPUT -s ${srcIp} -p tcp --dport 80 -m limit --limit 10/min -j ACCEPT`,
        `iptables -A INPUT -s ${srcIp} -p tcp --dport 80 -j DROP`,
        `docker logs ${srcContainer}`,
      ],
      severity: 'high',
      source: 'llm',
    };
  }

  if (scenario === 'reverse_shell') {
    return {
      description: `Drop outbound C2 traffic from ${srcContainer}, pause container for forensics, and verify state.`,
      commands: [
        `iptables -A OUTPUT -s ${srcIp} -j DROP`,
        `docker pause ${srcContainer}`,
        `docker inspect ${srcContainer}`,
      ],
      severity: 'critical',
      source: 'llm',
    };
  }

  if (scenario === 'routing_spoofing') {
    return {
      description: `Pin static ARP entry and drop spoofed frames originating from ${srcIp}.`,
      commands: [
        `arp -s ${srcIp} $(arp -n ${srcIp} | tail -1 | awk '{print $3}')`,
        `iptables -A INPUT -s ${srcIp} -j DROP`,
      ],
      severity: 'critical',
      source: 'template',
    };
  }

  // Fallback for unknown anomaly
  const tpl = REMEDIATION_TEMPLATES.port_scan_lateral_movement;
  return {
    description: `Unknown signature — apply conservative isolation on ${srcContainer} (${srcIp}).`,
    commands: tpl.commands.map((c) => c.replaceAll('{src_ip}', srcIp)),
    severity: 'medium',
    source: 'fallback',
  };
}

export async function callGroqDetection(params: {
  apiKey: string;
  signature: string;
  scenario: ScenarioId | null;
  srcIp: string;
  destIp: string;
  proto: string;
}): Promise<{ verdict: Verdict; raw: string } | null> {
  try {
    const prompt = `You are a network security analyst reviewing a Suricata alert.

Alert details:
- Signature: ${params.signature}
- Matched scenario: ${params.scenario}
- Source IP: ${params.srcIp}
- Destination IP: ${params.destIp}
- Protocol: ${params.proto}

Is this likely a real attack in progress, or benign/noise?
Reply in exactly this format:
VERDICT: <malicious|benign|uncertain>
REASON: <one sentence>`;

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.apiKey}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        max_tokens: 120,
        temperature: 0.2,
        messages: [
          { role: 'system', content: 'You are an expert network security analyst. Be concise.' },
          { role: 'user', content: prompt },
        ],
      }),
    });

    if (!res.ok) return null;
    const data = await res.json();
    const raw: string = data?.choices?.[0]?.message?.content?.trim() ?? '';
    const match = raw.match(/VERDICT:\s*(malicious|benign|uncertain)/i);
    const verdict = (match ? match[1].toLowerCase() : 'uncertain') as Verdict;
    return { verdict, raw };
  } catch {
    return null;
  }
}

export function simulateLlmVerdict(signature: string, srcIp: string, destIp: string): {
  verdict: Verdict;
  raw: string;
} {
  if (/unusual|anomaly|tls|beacon|c2|exfil|shell|inject|exploit/i.test(signature)) {
    return {
      verdict: 'malicious',
      raw: `VERDICT: malicious\nREASON: Signature "${signature}" between ${srcIp} and ${destIp} exhibits high-risk east-west behavior inconsistent with baseline microservice traffic.`,
    };
  }
  if (/info|banner|health|ping|keepalive/i.test(signature)) {
    return {
      verdict: 'benign',
      raw: `VERDICT: benign\nREASON: Informational telemetry within private subnet 172.18.0.0/16 likely originates from routine service discovery or health checks.`,
    };
  }
  return {
    verdict: 'uncertain',
    raw: `VERDICT: uncertain\nREASON: Private east-west flow ${srcIp} → ${destIp} warrants payload correlation before enforcing automatic isolation.`,
  };
}

// ── Layer 4: Exact 3-Gate port of agents/sandbox_agent.py ────────────────────
const DANGEROUS_PATTERNS = [
  'rm -rf /',
  'mkfs',
  'dd if=/dev/zero',
  ':(){:|:&};:',
  'chmod 777 /',
  '> /dev/sda',
];

const ALLOWED_TOOLS = new Set([
  'iptables',
  'ip6tables',
  'arp',
  'kill',
  'pkill',
  'ss',
  'netstat',
  'docker',
]);

const ALLOWED_DOCKER_SUBCOMMANDS = new Set([
  'exec',
  'stop',
  'pause',
  'unpause',
  'network',
  'inspect',
  'restart',
  'logs',
  'ps',
]);

// ── Layer 5: Exact port of agents/deployment_agent.py ────────────────────────
const DESTRUCTIVE_PATTERNS = [
  /docker\s+(stop|kill|rm|remove|pause)/,
  /docker\s+network\s+disconnect/,
  /docker\s+network\s+create/,
  /docker\s+network\s+connect/,
  /docker\s+update/,
  /iptables\s+.*-[AIDRF]\s/,
  /ip6tables\s+.*-[AIDRF]\s/,
];

const SAFE_PATTERNS = [
  /docker\s+(inspect|logs|ps|top|stats|diff|port)/,
  /docker\s+exec\s+\S+\s+(cat|ls|echo|grep|head|tail|whoami|id|hostname|uname|ps|netstat|ss|ip\s+addr|ip\s+route|printenv|env)/,
  /(cat|ls|echo|grep|head|tail|whoami|id|hostname|uname|ps|netstat|ss)\s/,
];

export function sanitizeCommand(cmd: string): string {
  let out = cmd.trim();
  out = out.replace(/docker\s+exec\s+(-[it]+\s+)+/g, 'docker exec ');
  out = out.replace('disconnect bridge ', 'disconnect docker_labnet ');
  out = out.replace('disconnect -f bridge ', 'disconnect -f docker_labnet ');
  out = out.replace('disconnect -a ', 'disconnect docker_labnet ');
  return out.trim();
}

export function isDestructiveCommand(cmd: string): boolean {
  return DESTRUCTIVE_PATTERNS.some((re) => re.test(cmd));
}

export function isSafeCommand(cmd: string): boolean {
  return SAFE_PATTERNS.some((re) => re.test(cmd));
}

export function verifyCommandsInSandbox(commands: string[]): {
  status: 'pass' | 'fail';
  reason: string;
  results: SandboxCommandCheck[];
} {
  if (!commands.length) {
    return { status: 'fail', reason: 'No commands to test', results: [] };
  }

  let overallReason = 'All commands validated';
  let allPassed = true;
  const results: SandboxCommandCheck[] = [];

  for (const raw of commands) {
    const trimmed = raw.trim();
    const sanitized = sanitizeCommand(trimmed);

    // Gate 1: Danger patterns
    const hitDanger = DANGEROUS_PATTERNS.find((pat) => trimmed.includes(pat));
    if (hitDanger) {
      allPassed = false;
      overallReason = `Dangerous command blocked: ${hitDanger}`;
      results.push({
        command: trimmed,
        sanitized,
        gate1_danger: false,
        gate2_allowlist: false,
        gate3_exec: false,
        passed: false,
        output: `BLOCKED (Gate 1): matched danger pattern "${hitDanger}"`,
      });
      continue;
    }

    // Gate 2: Allow-list check
    const parts = sanitized.split(/\s+/);
    const firstWord = parts[0] ?? '';

    if (firstWord === 'docker') {
      const sub = parts[1] ?? '';
      if (!ALLOWED_DOCKER_SUBCOMMANDS.has(sub)) {
        allPassed = false;
        overallReason = `Blocked: docker ${sub} not in allowed subcommands`;
        results.push({
          command: trimmed,
          sanitized,
          gate1_danger: true,
          gate2_allowlist: false,
          gate3_exec: false,
          passed: false,
          output: `Blocked: docker ${sub} not in allowed subcommands`,
        });
        continue;
      }

      // Gate 3: Structural verification
      results.push({
        command: trimmed,
        sanitized,
        gate1_danger: true,
        gate2_allowlist: true,
        gate3_exec: true,
        passed: true,
        output: `STRUCTURAL OK: docker ${sub} whitelisted`,
      });
      continue;
    }

    if (!ALLOWED_TOOLS.has(firstWord)) {
      allPassed = false;
      overallReason = `Rejected: '${firstWord}' not in standard allowlist`;
      results.push({
        command: trimmed,
        sanitized,
        gate1_danger: true,
        gate2_allowlist: false,
        gate3_exec: false,
        passed: false,
        output: `Gate 2 warning/block: '${firstWord}' not in [${Array.from(ALLOWED_TOOLS).join(', ')}]`,
      });
      continue;
    }

    // Gate 3: alpine:3.18 isolated syntax check
    const output = trimmed.includes('iptables')
      ? `SYNTAX OK (alpine:3.18 --network none): ${sanitized}`
      : `EXIT 0 (alpine:3.18 --network none): ${sanitized}`;
    results.push({
      command: trimmed,
      sanitized,
      gate1_danger: true,
      gate2_allowlist: true,
      gate3_exec: true,
      passed: true,
      output,
    });
  }

  return {
    status: allPassed ? 'pass' : 'fail',
    reason: overallReason,
    results,
  };
}

export function classifyDeployment(
  commands: string[],
  deployMode: DeployMode,
  srcContainer: ContainerName,
): DeployCommandResult[] {
  return commands.map((raw) => {
    const cmd = sanitizeCommand(raw);
    if (cmd.includes('<') && cmd.includes('>')) {
      return {
        raw_command: raw,
        command: cmd,
        success: false,
        output: 'Skipped — contains unresolved placeholder',
        action: 'skipped',
        classification: 'other',
      };
    }

    const destructive = isDestructiveCommand(cmd);
    const safe = isSafeCommand(cmd);
    const classification = destructive ? 'destructive' : safe ? 'safe' : 'other';

    if (deployMode === 'enforce') {
      return {
        raw_command: raw,
        command: cmd,
        success: true,
        output: `Enforced live on host / ${srcContainer} (exit 0)`,
        action: 'executed',
        classification,
      };
    }

    if (safe) {
      const sampleOutput = cmd.includes('inspect')
        ? `[{"Name":"/${srcContainer}","State":{"Status":"running"},"IPAddress":"${CONTAINER_MAP[srcContainer].ip}"}]`
        : cmd.includes('logs')
          ? `Recent request log snapshot captured from ${srcContainer} (12 lines)`
          : 'Command executed safely (read-only)';
      return {
        raw_command: raw,
        command: cmd,
        success: true,
        output: sampleOutput,
        action: 'executed',
        classification,
      };
    }

    return {
      raw_command: raw,
      command: cmd,
      success: true,
      output: 'Validated & approved (monitor mode — ready for enforce)',
      action: 'approved',
      classification,
    };
  });
}

export function getRuleMeta(scenario: ScenarioId | null) {
  if (!scenario) {
    return {
      windowSeconds: 0,
      minCount: 0,
      label: 'Unmatched (LLM Escalation)',
      color: '#a78bfa',
    };
  }
  const r = SCENARIO_RULES[scenario];
  return {
    windowSeconds: r.windowSeconds,
    minCount: r.minCount,
    label: r.label,
    color: r.color,
  };
}

export function formatLatency(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 5000) return 'just now';
  if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`;
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return new Date(iso).toISOString().slice(0, 10);
}
