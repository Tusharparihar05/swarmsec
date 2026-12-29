import { useState } from 'react';
import {
  Brain,
  CheckCircle2,
  Cpu,
  Download,
  KeyRound,
  Plus,
  Sparkles,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import type {
  CompanyKnowledgeItem,
  LlmConfig,
  LlmProviderId,
  ScenarioId,
} from '../types/swarmsec';
import { buildFineTuningJsonl, PROVIDER_PRESETS } from '../engine/llmService';
import { PageGuide } from '../components/PageGuide';
import { ScenarioChip, SectionHeader } from '../components/ui';

export function MemoryPage({
  llmConfig,
  onSaveLlmConfig,
  memory,
  onAddMemory,
  onDeleteMemory,
}: {
  llmConfig: LlmConfig;
  onSaveLlmConfig: (cfg: LlmConfig) => void;
  memory: CompanyKnowledgeItem[];
  onAddMemory: (item: Omit<CompanyKnowledgeItem, 'id' | 'createdAt' | 'source'>) => void;
  onDeleteMemory: (id: string) => void;
}) {
  const [provider, setProvider] = useState<LlmProviderId>(llmConfig.provider);
  const [apiKey, setApiKey] = useState(llmConfig.apiKey);
  const [model, setModel] = useState(llmConfig.model);
  const [baseUrl, setBaseUrl] = useState(llmConfig.baseUrl);
  const [companyName, setCompanyName] = useState(llmConfig.companyName);

  // Add knowledge form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CompanyKnowledgeItem['category']>('runbook');
  const [scenario, setScenario] = useState<ScenarioId | 'all'>('all');
  const [content, setContent] = useState('');
  const [commandsText, setCommandsText] = useState('');

  const isLive =
    llmConfig.provider !== 'none' &&
    (llmConfig.provider === 'custom' || Boolean(llmConfig.apiKey.trim()));

  const handleProviderChange = (next: LlmProviderId) => {
    setProvider(next);
    setModel(PROVIDER_PRESETS[next].defaultModel);
    setBaseUrl(PROVIDER_PRESETS[next].defaultUrl);
  };

  const handleSaveConfig = () => {
    onSaveLlmConfig({
      provider,
      apiKey: apiKey.trim(),
      model: model.trim() || PROVIDER_PRESETS[provider].defaultModel,
      baseUrl: baseUrl.trim() || PROVIDER_PRESETS[provider].defaultUrl,
      companyName: companyName.trim() || 'Acme Security',
    });
  };

  const handleAdd = () => {
    if (!title.trim() || !content.trim()) return;
    const cmds = commandsText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    onAddMemory({
      title: title.trim(),
      category,
      scenario,
      content: content.trim(),
      preferredCommands: cmds.length ? cmds : undefined,
    });
    setTitle('');
    setContent('');
    setCommandsText('');
  };

  const exportJsonl = () => {
    const jsonl = buildFineTuningJsonl(llmConfig.companyName, memory);
    const blob = new Blob([jsonl], { type: 'application/jsonl' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `swarmsec-${(llmConfig.companyName || 'company').toLowerCase().replace(/\W+/g, '-')}-finetune.jsonl`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const feedbackCount = memory.filter((m) => m.source === 'incident_feedback').length;

  return (
    <div className="animate-enter space-y-6">
      <SectionHeader
        eyebrow="Adaptive AI · RAG Memory"
        title="AI Brain & Company Memory"
        description="Connect any LLM your company trusts (ChatGPT/OpenAI, Groq, or private Ollama/vLLM) and teach SwarmSec from your own security policies, runbooks, and analyst feedback."
        actions={
          <button
            onClick={exportJsonl}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-500/50 hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            Export Fine-Tune JSONL
          </button>
        }
      />

      <PageGuide
        title="AI Brain & Company Memory"
        summary="Understand how SwarmSec uses your LLM API key vs offline rules, and how it adapts continuously from company data."
        steps={[
          'Choose your AI provider below (OpenAI/ChatGPT, Groq, Custom private LLM, or Offline Local Engine) and click Save AI Settings.',
          'Add your company policies or runbooks below — SwarmSec automatically injects matching items into every future Detection & Remediation prompt (RAG).',
          'Open any incident and click "Approve & Teach AI" to turn resolved attacks into permanent learned memory, or export a JSONL fine-tuning dataset.',
        ]}
        whyItMatters="Production companies don't blindly retrain ChatGPT on every alert — that's slow and risky. Instant RAG Company Memory adapts responses immediately while keeping full human control and auditability."
      />

      {/* Honest Status Banner: Live LLM vs Deterministic */}
      <div
        className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
          isLive
            ? 'border-emerald-500/30 bg-emerald-500/[0.06]'
            : 'border-amber-500/30 bg-amber-500/[0.06]'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`rounded-xl border p-2 ${
              isLive
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-400'
            }`}
          >
            {isLive ? <Sparkles className="h-5 w-5" /> : <Cpu className="h-5 w-5" />}
          </div>
          <div>
            <div className="font-mono text-xs font-bold uppercase tracking-wider text-white">
              {isLive
                ? `Active Engine: LIVE ${PROVIDER_PRESETS[llmConfig.provider].label.split(' ')[0].toUpperCase()} (${llmConfig.model})`
                : 'Active Engine: Deterministic Local Engine (No API Key Entered)'}
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
              {isLive
                ? `Every new attack in Attack Lab calls your ${llmConfig.model} API directly for BOTH alert reasoning AND remediation generation — enriched with ${memory.length} Company Memory entries.`
                : 'Right now solutions are generated deterministically from real SwarmSec regex rules, Neo4j BFS, and scenario templates. Add your OpenAI, Groq, or private LLM key below to switch to live AI generation.'}
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-slate-700 bg-black/35 px-3 py-1 font-mono text-[10px] text-slate-300">
          {memory.length} memories · {feedbackCount} learned
        </span>
      </div>

      {/* How "Self-Learning" Works Honestly */}
      <div className="grid gap-3 md:grid-cols-3">
        {[
          {
            step: '1. Retrieve (RAG)',
            title: 'Match Company Data',
            desc: 'When an alert arrives, SwarmSec pulls relevant policies, runbooks, and approved past fixes for that scenario.',
          },
          {
            step: '2. Reason & Fix',
            title: 'Prompt Your LLM',
            desc: 'Those company rules are injected straight into your ChatGPT / Groq / Ollama prompt so fixes follow YOUR standards.',
          },
          {
            step: '3. Learn & Export',
            title: 'Feedback Loop → JSONL',
            desc: 'Clicking "Approve & Teach AI" adds the incident to Memory instantly. Export JSONL anytime to fine-tune a private model.',
          },
        ].map((item) => (
          <div key={item.step} className="panel rounded-2xl p-4">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
              {item.step}
            </div>
            <div className="mt-1 text-sm font-bold text-white">{item.title}</div>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.desc}</p>
          </div>
        ))}
      </div>

      {/* Provider Config Card */}
      <div className="panel rounded-2xl p-5">
        <div className="mb-4 flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-cyan-400" />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
            Connect Company LLM Provider (Stored Only in This Tab)
          </h3>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {(['none', 'openai', 'groq', 'custom'] as LlmProviderId[]).map((id) => {
            const active = provider === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleProviderChange(id)}
                className={`rounded-xl border p-3 text-left transition ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/10'
                    : 'border-slate-800 bg-black/30 hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-bold text-white">
                  {id === 'none'
                    ? 'Offline Engine'
                    : id === 'openai'
                      ? 'OpenAI · ChatGPT'
                      : id === 'groq'
                        ? 'Groq · Fast Free'
                        : 'Custom / Private LLM'}
                </div>
                <div className="mt-1 font-mono text-[10px] text-slate-400">
                  {PROVIDER_PRESETS[id].defaultModel}
                </div>
              </button>
            );
          })}
        </div>

        <p className="mt-3 text-xs text-slate-400">{PROVIDER_PRESETS[provider].hint}</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-slate-400">
              Company / Organization Name
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Acme Corp Security"
              className="w-full rounded-lg border border-slate-700 bg-black/50 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-slate-400">
              Model ID
            </label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={PROVIDER_PRESETS[provider].defaultModel}
              className="w-full rounded-lg border border-slate-700 bg-black/50 px-3 py-2 font-mono text-xs text-white outline-none focus:border-cyan-400"
            />
          </div>

          {provider !== 'none' && (
            <>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-slate-400">
                  API Key {provider === 'custom' ? '(optional for local Ollama)' : '(entered manually, never stored on a server)'}
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={PROVIDER_PRESETS[provider].placeholder}
                  className="w-full rounded-lg border border-slate-700 bg-black/50 px-3 py-2 font-mono text-xs text-white outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-slate-400">
                  API Base URL
                </label>
                <input
                  type="text"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder={PROVIDER_PRESETS[provider].defaultUrl}
                  className="w-full rounded-lg border border-slate-700 bg-black/50 px-3 py-2 font-mono text-xs text-white outline-none focus:border-cyan-400"
                />
              </div>
            </>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            onClick={handleSaveConfig}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Save AI Settings
          </button>
          <span className="text-[11px] text-slate-500">
            Security note: Keys live only in browser <code className="font-mono">sessionStorage</code> and are cleared when the tab closes. In enterprise production, proxy keys through your backend vault.
          </span>
        </div>
      </div>

      {/* Knowledge Base + Add Form */}
      <div className="grid gap-4 lg:grid-cols-5">
        {/* Add Policy / Runbook */}
        <div className="panel rounded-2xl p-5 lg:col-span-2">
          <div className="mb-3 flex items-center gap-2">
            <Plus className="h-4 w-4 text-cyan-400" />
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
              Teach SwarmSec Company Knowledge
            </h3>
          </div>
          <div className="space-y-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Rule title (e.g., Block SSH brute force via rate limit)"
              className="w-full rounded-lg border border-slate-700 bg-black/50 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CompanyKnowledgeItem['category'])}
                className="rounded-lg border border-slate-700 bg-black/50 px-2.5 py-2 text-xs text-white outline-none focus:border-cyan-400"
              >
                <option value="policy">Policy</option>
                <option value="runbook">Runbook</option>
                <option value="asset">Critical Asset</option>
                <option value="feedback">Feedback Lesson</option>
              </select>
              <select
                value={scenario}
                onChange={(e) => setScenario(e.target.value as ScenarioId | 'all')}
                className="rounded-lg border border-slate-700 bg-black/50 px-2.5 py-2 text-xs text-white outline-none focus:border-cyan-400"
              >
                <option value="all">All scenarios</option>
                <option value="port_scan_lateral_movement">Port Scan</option>
                <option value="api_abuse">API Abuse</option>
                <option value="reverse_shell">Reverse Shell</option>
                <option value="routing_spoofing">ARP Spoof</option>
              </select>
            </div>
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Describe how SwarmSec should decide or remediate for your company..."
              className="w-full rounded-lg border border-slate-700 bg-black/50 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
            />
            <textarea
              rows={2}
              value={commandsText}
              onChange={(e) => setCommandsText(e.target.value)}
              placeholder="Optional preferred commands (one per line)..."
              className="w-full rounded-lg border border-slate-700 bg-black/50 px-3 py-2 font-mono text-[11px] text-white outline-none focus:border-cyan-400"
            />
            <button
              onClick={handleAdd}
              disabled={!title.trim() || !content.trim()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-45"
            >
              <Brain className="h-3.5 w-3.5" />
              Add to Company Memory
            </button>
          </div>
        </div>

        {/* Stored Memory List */}
        <div className="panel rounded-2xl p-5 lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="h-4 w-4 text-violet-400" />
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
                Active Company Memory ({memory.length})
              </h3>
            </div>
            <span className="font-mono text-[10px] text-slate-500">Auto-injected via RAG</span>
          </div>

          <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
            {memory.map((item) => (
              <div key={item.id} className="rounded-xl border border-slate-800 bg-black/35 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded border border-violet-500/30 bg-violet-500/10 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase text-violet-300">
                      {item.category}
                    </span>
                    {item.scenario === 'all' ? (
                      <span className="rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 font-mono text-[9.5px] text-slate-300">
                        All scenarios
                      </span>
                    ) : (
                      <ScenarioChip scenario={item.scenario} />
                    )}
                    {item.source === 'incident_feedback' && (
                      <span className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9.5px] text-emerald-300">
                        <ThumbsUp className="h-2.5 w-2.5" /> Learned from Feedback
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => onDeleteMemory(item.id)}
                    className="rounded p-1 text-slate-500 transition hover:text-rose-400"
                    title="Remove memory entry"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-2 text-xs font-semibold text-white">{item.title}</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.content}</p>
                {item.preferredCommands && item.preferredCommands.length > 0 && (
                  <pre className="mt-2 overflow-x-auto rounded-lg border border-slate-800 bg-[#0f172a] px-2.5 py-1.5 font-mono text-[10px] text-emerald-300">
                    {item.preferredCommands.join('\n')}
                  </pre>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
