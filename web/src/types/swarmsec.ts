export type PageId =
  | 'overview'
  | 'simulator'
  | 'topology'
  | 'pipeline'
  | 'incidents'
  | 'memory'
  | 'agents'
  | 'evaluation'
  | 'deploy';

export type LlmProviderId = 'none' | 'openai' | 'groq' | 'custom';

export interface LlmConfig {
  provider: LlmProviderId;
  apiKey: string;
  model: string;
  baseUrl: string;
  companyName: string;
}

export interface CompanyKnowledgeItem {
  id: string;
  title: string;
  category: 'policy' | 'runbook' | 'feedback' | 'asset';
  scenario: ScenarioId | 'all';
  content: string;
  preferredCommands?: string[];
  source: 'manual' | 'incident_feedback' | 'preset';
  createdAt: string;
  rating?: 'approved' | 'rejected';
}

export type DeployMode = 'monitor' | 'enforce';

export type ScenarioId =
  | 'port_scan_lateral_movement'
  | 'api_abuse'
  | 'routing_spoofing'
  | 'reverse_shell';

export type Severity = 'critical' | 'high' | 'medium' | 'low';

export type Verdict = 'malicious' | 'benign' | 'uncertain';

export type ContainerName =
  | 'web'
  | 'api'
  | 'db'
  | 'admin'
  | 'redis'
  | 'mongodb'
  | 'neo4j'
  | 'suricata';

export type AgentStageId =
  | 'suricata'
  | 'detection'
  | 'context'
  | 'remediation'
  | 'sandbox'
  | 'deployment'
  | 'logger';

export interface RuleResult {
  scenario: ScenarioId | null;
  recent_count: number;
  window_seconds: number;
  min_count: number;
  threshold_met: boolean;
  needs_llm_review: boolean;
  deduplicated?: boolean;
}

export interface DetectionEvent {
  id: string;
  timestamp: string;
  src_ip: string;
  dest_ip: string;
  src_container: ContainerName;
  dest_container: ContainerName;
  proto: string;
  sid: number;
  signature: string;
  rule_result: RuleResult;
  llm_verdict: string | null;
  verdict_label: Verdict | 'rule_confirmed';
  latency_ms: number;
}

export interface ContextEvent {
  id: string;
  detection_id: string;
  timestamp: string;
  src_ip: string;
  src_container: ContainerName;
  blast_radius: ContainerName[];
  attack_paths: ContainerName[][];
  scenario: ScenarioId | null;
  signature: string;
  cypher: string;
  latency_ms: number;
}

export interface RemediationPlan {
  id: string;
  context_id: string;
  timestamp: string;
  description: string;
  commands: string[];
  severity: Severity;
  target_container: ContainerName;
  source: 'llm' | 'template' | 'fallback';
  src_container: ContainerName;
  src_ip: string;
  scenario: ScenarioId | null;
  latency_ms: number;
}

export interface SandboxCommandCheck {
  command: string;
  sanitized: string;
  gate1_danger: boolean;
  gate2_allowlist: boolean;
  gate3_exec: boolean;
  passed: boolean;
  output: string;
}

export interface VerifiedResult {
  id: string;
  remediation_id: string;
  timestamp: string;
  status: 'pass' | 'fail';
  reason: string;
  test_results: SandboxCommandCheck[];
  plan: RemediationPlan;
  latency_ms: number;
}

export interface DeployCommandResult {
  command: string;
  raw_command: string;
  success: boolean;
  output: string;
  action: 'executed' | 'approved' | 'skipped' | 'failed';
  classification: 'destructive' | 'safe' | 'other';
}

export interface IncidentRecord {
  id: string;
  logged_at: string;
  type: 'auto_remediated' | 'escalated';
  deploy_mode: DeployMode;
  scenario: ScenarioId | null;
  src_container: ContainerName;
  dest_container: ContainerName;
  src_ip: string;
  dest_ip: string;
  signature: string;
  sid: number;
  proto: string;
  severity: Severity;
  remediation_source: 'llm' | 'template' | 'fallback';
  description: string;
  commands: string[];
  blast_radius: ContainerName[];
  attack_paths: ContainerName[][];
  rule_result: RuleResult;
  llm_verdict: string | null;
  verdict_label: Verdict | 'rule_confirmed';
  sandbox_status: 'pass' | 'fail';
  sandbox_reason: string;
  sandbox_results: SandboxCommandCheck[];
  deploy_results: DeployCommandResult[];
  escalation_note?: string;
  stage_latencies_ms: {
    suricata: number;
    detection: number;
    context: number;
    remediation: number;
    sandbox: number;
    deployment: number;
  };
  total_latency_ms: number;
  is_live_run?: boolean;
  llm_provider_used?: string;
  memory_matches?: CompanyKnowledgeItem[];
  feedback?: 'approved' | 'rejected' | null;
}

export interface BusMessage {
  id: string;
  timestamp: string;
  channel:
    | 'suricata:eve.json'
    | 'swarmsec:detections'
    | 'swarmsec:context'
    | 'swarmsec:remediation'
    | 'swarmsec:verified'
    | 'mongodb:incidents';
  publisher: string;
  subscribers: string[];
  payload: Record<string, unknown>;
}

export interface StageState {
  id: AgentStageId;
  status: 'idle' | 'active' | 'done' | 'blocked';
  latencyMs?: number;
  detail?: string;
}

export interface LiveBackendConfig {
  url: string;
  connected: boolean;
  lastChecked?: string;
  stats?: {
    total_detections: number;
    total_contexts: number;
    total_remediations: number;
    total_verified: number;
    total_incidents: number;
    passed: number;
    failed: number;
    auto_remediated: number;
    escalated: number;
  };
}

export interface AttackPreset {
  id: string;
  title: string;
  shortTitle: string;
  scenario: ScenarioId;
  script: string;
  sid: number;
  signature: string;
  srcContainer: ContainerName;
  destContainer: ContainerName;
  proto: string;
  severity: Severity;
  burstCount: number;
  payloadPreview: string;
  description: string;
  mitre: string;
}

export interface ContainerNodeDef {
  name: ContainerName;
  ip: string;
  image: string;
  role: string;
  ports: string;
  tier: 'edge' | 'app' | 'data' | 'isolated' | 'security' | 'infra';
  x: number;
  y: number;
  description: string;
}
