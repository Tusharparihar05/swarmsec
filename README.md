<div align="center">

# 🛡️ SwarmSec

### Autonomous Multi-Agent Cloud Security Platform for Container Environments

[![Live Demo](https://img.shields.io/badge/Live_Demo-SwarmSec_Command-0284c7.svg)](https://web-self-gamma-81.vercel.app/)
[![Web Console](https://img.shields.io/badge/Frontend-React_19_%2B_Vite-22d3ee.svg)](web/)
[![Python 3.11](https://img.shields.io/badge/Agents-Python_3.11-blue.svg)](agents/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED.svg)](docker/docker-compose.yml)
[![Suricata](https://img.shields.io/badge/IDS-Suricata-EF3B2D.svg)](docker/suricata/rules/local.rules)
[![Neo4j](https://img.shields.io/badge/Graph-Neo4j_5-008CC1.svg)](agents/load_topology.py)
[![Groq](https://img.shields.io/badge/LLM-Groq-F55036.svg)](https://console.groq.com)
[![License: Academic](https://img.shields.io/badge/Mode-MONITOR_%2F_ENFORCE-10b981.svg)](agents/deployment_agent.py)

**SwarmSec detects, maps blast radius, generates fixes, sandbox-verifies commands, and deploys container remediations in under 5 seconds — using 6 cooperating AI agents orchestrated over Redis Pub/Sub.**

🚀 **[Try SwarmSec Live on Vercel → https://web-self-gamma-81.vercel.app/](https://web-self-gamma-81.vercel.app/)**

[Web Console](#-swarmsec-command--web-console-web) • [Why Suricata?](#-why-suricata) • [Architecture](#-architecture) • [Quick Start](#-quick-start) • [Company Rollout](#-enterprise--company-adoption-guide) • [Evaluation](#-recorded-evaluation-results)

</div>

---

## 🎯 What SwarmSec Solves

Traditional container security relies on isolated IDS alerts, static firewall rules, and manual incident-response playbooks. That leaves teams facing three critical gaps:

| Problem | Traditional Tooling | SwarmSec |
|---------|---------------------|----------|
| **Alert fatigue & blind spots** | Signature-only alerts; novel anomalies pile up for manual triage | Two-layer detection: deterministic regex/threshold windows + LLM reasoning + **30s dedup cooldown** |
| **Zero network context** | Raw IP alerts with no container identity or impact view | **Neo4j** maps container IPs and computes multi-hop **blast radius** before responding |
| **Slow, risky remediation** | Humans take 30+ min, or scripts run untested fixes on production | Generates Docker/`iptables` fixes, validates across **3 sandbox gates**, and runs safely in **MONITOR** or **ENFORCE** mode |

---

## 🌐 SwarmSec Command — Web Console (`web/`)

SwarmSec ships with a complete, deployable **React 19 + TypeScript + Vite + Tailwind CSS v4** command center in [`web/`](web/). Anyone can open and use it immediately — with **zero Docker setup required** — or connect it live to your running SwarmSec Docker stack.

### Key Pages & Built-In User Guides
Every page includes a collapsible **Quick Guide** explaining what it does, what to try, and why teams need it — plus an interactive **5-Step Product Tour** (`Tour` button in the top bar) and **`⌘K` Quick Command Palette**.

| Page | Capabilities |
|------|-------------|
| **Overview** | Executive KPIs, one-click attack scenarios, live 7-stage Redis Pub/Sub animation, scenario/severity charts, and SwarmSec vs Manual SOC speedup |
| **Attack Lab** | Fire all 5 real scenarios (TCP SYN Scan, SQLi, XSS, Reverse Shell, ARP Spoof) + Novel Anomaly (LLM review), **25× Alert Flood** dedup test, Custom Suricata Alert Builder, and **Sandbox Gate Stress Test** (`docker rm`) |
| **Topology & Blast** | Interactive SVG graph of all 8 containers mirroring `load_topology.py` (`web ✕ admin` isolation highlighted), dynamic `CAN_REACH` path tracing, and copyable Neo4j Cypher queries |
| **Pipeline & Sandbox** | Live `PSUBSCRIBE "swarmsec:*"` JSON stream + interactive **3-Gate Sandbox Command Tester** matching `sandbox_agent.py` and `deployment_agent.py` |
| **Incidents & Audit** | Searchable, filterable forensic log, slide-over trace drawer with stage latencies, **Approve & Teach AI** feedback buttons, and **CSV / JSON export** |
| **AI Brain & Memory** | Connect **OpenAI (ChatGPT)**, **Groq**, **Custom Ollama/vLLM**, or **Offline Deterministic Engine**. Manage company policies/runbooks injected into LLM prompts via **RAG**, learn from incident feedback, and **export fine-tuning JSONL** datasets |
| **Agents & Rules** | **Why Suricata?** decision record, all 6 agent cards, Layer-1 regex/threshold table, and verbatim `local.rules` (SID `1000002`–`1000006`) |
| **Evaluation** | Throughput funnel, sandbox pass/fail donut, typical stage-wise latency breakdown, and capability matrix vs Suricata, Falco, and classic MAS-IDS |
| **Integrations & Deploy** | 3-phase company adoption guide, optional **Groq BYOK** (`sessionStorage`), Live Lab API connector, **Interactive `.env` Config Generator**, tabbed deployment guides (Vercel/Netlify, Docker, K8s blueprint, API endpoints), and **Enterprise Readiness Checklist** |

### Run the Web Console Locally
```bash
cd web
npm install
npm run dev       # http://localhost:5173
npm run build     # production static bundle in web/dist/
```

### Deploy Publicly in 60 Seconds (Zero Config)
Both [`web/vercel.json`](web/vercel.json) and [`web/netlify.toml`](web/netlify.toml) are pre-configured:

- **Vercel:** `cd web && npx vercel --prod` (or import the GitHub repo on [vercel.com](https://vercel.com) with Root Directory: `web`, Framework: `Vite`, Build: `npm run build`, Output: `dist`).
- **Netlify / Cloudflare Pages:** Run `cd web && npm run build`, then deploy `web/dist/`.

---

## 🔍 Why Suricata?

Teams often ask why SwarmSec chose **Suricata** over Snort, Zeek, or Falco. Suricata serves as our fast, zero-license **sensor layer**, while SwarmSec's 6 agents supply the reasoning, topology context, safety sandbox, and automated response that no IDS provides alone.

- **Multi-threaded wire speed** — Inspects packets across all CPU cores natively, unlike legacy single-threaded Snort 2.x.
- **Structured `EVE JSON` output** — Emits machine-readable JSON alerts, flows, HTTP metadata, and TLS events that feed `detection_agent.py` cleanly.
- **Zero-tap container sniffing** — Running with `network_mode: "container:web"` captures live container traffic with no mirror ports or custom kernel eBPF modules.
- **Open rules + Emerging Threats** — Combines 52,000+ community signatures with custom SwarmSec rules (SID `1000002`–`1000006`) at $0 licensing cost.

| Sensor Tool | Primary Focus | Strength | Gap Addressed by SwarmSec |
|-------------|---------------|----------|---------------------------|
| **Suricata** *(chosen)* | Network IDS (multi-threaded) | Rich EVE JSON, fast custom rules, easy container sidecar | No container context, blast radius, or auto-remediation alone |
| **Snort** | Legacy Network IDS | Large classic rule library | Historically single-threaded; heavier JSON integration |
| **Zeek (Bro)** | Protocol metadata analyzer | Deep forensic protocol logs | Requires custom scripting; not drop-in signature alerting |
| **Falco** | Runtime syscall security | Kernel-level process & file monitoring | Complementary — monitors syscalls rather than east-west network packets |

> **Note on SID 1000006 (ARP Spoofing):** In Suricata 8.x, `alert arp` rules require enabling ARP detection (`app-layer.protocols.arp.detection-enabled`) in `suricata.yaml`. All TCP/HTTP custom rules (SID `1000002`–`1000005`) load by default; ARP spoofing is fully testable inside the web Attack Lab.

---

## 🏗️ Architecture

```
                        ┌──────────────────────────────────────────┐
                        │          DOCKER CONTAINER LAB            │
                        │  ┌─────┐ ┌─────┐ ┌────┐ ┌───────┐        │
                        │  │ web │→│ api │→│ db │ │ admin │        │
                        │  └──┬──┘ └─────┘ └────┘ └───────┘        │
                        │     │    ┌───────┐ ┌─────────┐ ┌─────┐   │
                        │     │    │ redis │ │ mongodb │ │neo4j│   │
                        │     │    └───────┘ └─────────┘ └─────┘   │
                        └─────┼────────────────────────────────────┘
                              │ monitors (network_mode: container:web)
                        ┌─────▼─────┐
                        │ Suricata  │  ← Network IDS (eve.json)
                        └─────┬─────┘
                              │ new alerts
            ┌─────────────────▼──────────────────┐
            │      AGENT 1: Detection Agent      │
            │  Layer 1: Regex + Threshold Rules  │
            │  Layer 2: Groq LLM (unmatched)     │
            │  Dedup: 30s cooldown per key       │
            └─────────────────┬──────────────────┘
                              │ Redis: swarmsec:detections
            ┌─────────────────▼──────────────────┐
            │   AGENT 2: Graph Context Agent     │
            │  IP → Container (docker inspect)   │
            │  Blast radius query (Neo4j Cypher) │
            └─────────────────┬──────────────────┘
                              │ Redis: swarmsec:context
            ┌─────────────────▼──────────────────┐
            │    AGENT 3: Remediation Agent      │
            │  Primary: Groq LLM JSON fix plan   │
            │  Fallback: Scenario templates      │
            └─────────────────┬──────────────────┘
                              │ Redis: swarmsec:remediation
            ┌─────────────────▼──────────────────┐
            │     AGENT 4: Sandbox Agent         │
            │  Gate 1: Danger pattern blocklist  │
            │  Gate 2: Tool/subcommand allowlist │
            │  Gate 3: alpine:3.18 --network none│
            └─────────────────┬──────────────────┘
                              │ Redis: swarmsec:verified
            ┌─────────────────▼──────────────────┐
            │    AGENT 5: Deployment Agent       │
            │  Sanitizer + MONITOR/ENFORCE mode  │
            │  Logs incidents to MongoDB         │
            └─────────────────┬──────────────────┘
                              │
            ┌─────────────────▼──────────────────┐
            │    AGENT 6: Mongo Audit Logger     │
            │  Subscribes to all 4 channels      │
            │  Persists UTC-stamped audit trail  │
            └─────────────────┬──────────────────┘
                              │
            ┌─────────────────▼──────────────────┐
            │ api_server.py → SwarmSec Command   │
            │ (React Web Console · web/)         │
            └────────────────────────────────────┘
```

### Redis Pub/Sub Channels

| Channel | Publisher | Subscribers |
|---------|-----------|-------------|
| `swarmsec:detections` | Detection Agent | Graph Context Agent, Mongo Logger |
| `swarmsec:context` | Graph Context Agent | Remediation Agent, Mongo Logger |
| `swarmsec:remediation` | Remediation Agent | Sandbox Agent, Mongo Logger |
| `swarmsec:verified` | Sandbox Agent | Deployment Agent, Mongo Logger |

### Neo4j Reachability Model
Defined in [`agents/load_topology.py`](agents/load_topology.py):
- Nodes: `web`, `api`, `db`, `admin`
- `CAN_REACH` edges: `web → api`, `api → db`, `admin → api`, `admin → db`
- **Core invariant:** There is **no** `web → admin` edge — a compromised front end cannot reach the isolated admin console.

---

## 🚀 Quick Start (Self-Hosted Docker Lab)

### Prerequisites
- Docker Desktop (or Docker Engine + Compose v2)
- Python 3.11+
- Optional: Free Groq API key from [console.groq.com](https://console.groq.com/keys) (or set `MOCK_LLM=true` for offline mode)

### 1. Clone & Install
```bash
git clone https://github.com/Tusharparihar05/swarmsec.git
cd swarmsec

python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env
# Edit .env → add your GROQ_API_KEY and verify NEO4J_PASSWORD
```

### 2. Start the 8-Container Lab
```bash
cd docker
docker compose up -d
cd ..
```
Starts: `web`, `api`, `db`, `admin`, `redis`, `mongodb`, `neo4j`, `suricata`.

### 3. Launch All 6 Agents (loads Neo4j topology automatically)
```bash
bash run_all_agents.sh
```
By default, `deployment_agent.py` runs in safe **`DEPLOY_MODE=monitor`** — validating and approving destructive commands without disconnecting your live containers. Set `DEPLOY_MODE=enforce` in `.env` only when you want live blocking.

### 4. Run Attack Scenarios (in a second terminal)
```bash
bash attacks/run_all_attacks.sh
```

### 5. Connect the Web Console Live (Optional)
```bash
# Terminal 3 — zero-dependency API bridge (http://localhost:8000)
source .venv/bin/activate
python api_server.py

# Terminal 4 — SwarmSec Command frontend (http://localhost:5173)
cd web && npm install && npm run dev
```
Open **Integrations & Deploy** in the web UI and click **Connect** on `http://localhost:8000` to sync live MongoDB stats.

| Bridge Endpoint | Description |
|-----------------|-------------|
| `GET /api/health` | MongoDB connectivity check |
| `GET /api/stats` | Live counts, sandbox pass/fail, scenario breakdown |
| `GET /api/incidents` | Recent incident records (`?limit=50`) |
| `GET /api/detections` | Recent detections (`?limit=50`) |
| `GET /api/contexts` | Blast-radius context analyses |
| `GET /api/topology` | Graph nodes and `CAN_REACH` edges |

---

## 🏢 Enterprise & Company Adoption Guide

SwarmSec is designed for gradual, low-risk rollout inside real engineering teams:

1. **Phase 1 — Evaluate Risk-Free (Day 1):** Share the deployed `web/` console so engineers, leads, and auditors can simulate attacks, test blast radius, and verify sandbox blocking without touching infrastructure.
2. **Phase 2 — Monitor Mode Rollout (Week 1):** Generate a custom `.env` inside **Integrations & Deploy**, attach Suricata to your edge container namespace, verify Neo4j `CAN_REACH` edges match real firewall policies, and run with `DEPLOY_MODE=monitor`.
3. **Phase 3 — Controlled Enforce Mode (Production):** Promote to `DEPLOY_MODE=enforce` on staging first, keep `api_server.py` behind TLS + auth/VPN, store secrets in a secrets manager, and review exported CSV/JSON audit logs.

### Production Security Notes
- **Never expose `api_server.py` directly to the public internet** without a reverse proxy, TLS, and authentication (it is intentionally a lightweight read-only bridge for local/internal networks).
- **LLM models & honesty note:** Without an API key in the web UI, solutions are generated **deterministically** by the local rules, Neo4j BFS, and scenario templates. Entering a key in **AI Brain & Memory** switches **both** Detection and Remediation to live LLM calls (**OpenAI `gpt-4o-mini`**, **Groq `llama-3.3-70b-versatile`**, or any **OpenAI-compatible Ollama/vLLM** endpoint), with keys stored solely in `sessionStorage`. Self-hosted Python agents call `qwen/qwen3.8-27b` on Groq (`agents/detection_agent.py`, `agents/remediation_agent.py`).
- **How Company Memory works:** Rather than retraining base LLM weights on every alert (expensive and risky), SwarmSec uses **in-context RAG memory** — matching company policies, runbooks, and analyst-approved fixes are injected into every LLM prompt, and you can export approved entries as **JSONL** anytime to fine-tune a private model.
- **Theme:** Ships in a clean, readable **aesthetic Light Mode** by default with a one-click **Light / Dark** toggle in the top bar.
- **Kubernetes migration path:** For Kubernetes teams, Suricata maps to a DaemonSet, Redis to a managed cluster, Neo4j to NetworkPolicy-derived graphs, and remediations to dry-run `NetworkPolicy` YAML patches gated by OPA/Gatekeeper.

---

## 📈 Recorded Evaluation Results

From [`evaluation_report.json`](evaluation_report.json) (captured `2026-11-27`):

| Metric | Recorded Value |
|--------|----------------|
| Total Detections | `80` |
| Graph Context Analyses | `43` |
| Remediation Plans Generated | `40` |
| Sandbox Verifications | `40` (`38` passed / `2` blocked) |
| Sandbox Pass Rate | **`95.0%`** |
| Auto-Remediated Incidents | `38` |
| Escalated (Unsafe Fix Blocked) | `2` |

### SwarmSec vs Baseline Suricata IDS

| Metric | Suricata Only | SwarmSec |
|--------|---------------|----------|
| Detection Method | Signature-based | **Signature + LLM** |
| False Positive Handling | Manual review | **Rule thresholds + LLM triage** |
| Context Awareness | None | **Neo4j blast radius** |
| Remediation | Manual / none | **Auto-generated (LLM + templates)** |
| Fix Verification | None | **3-gate sandbox testing** |
| Deployment | Manual | **MONITOR / ENFORCE auto-deployment** |
| Response Time | > 30 min (human) | **< 5 seconds** |
| Lateral Movement Viz | No | **Interactive graph DB + web UI** |
| Audit Trail | Log files | **MongoDB + searchable web console** |

Re-run evaluation anytime against your live MongoDB database:
```bash
python evaluate.py
```

*(Legacy Streamlit dashboard remains available via `streamlit run dashboard.py` on port `8501`.)*

---

## 🛠️ Tech Stack

| Component | Technology | Purpose |
|-----------|------------|---------|
| Web Console | React 19, TypeScript, Vite, Tailwind v4, Recharts | Standalone interactive SOC product (`web/`) |
| API Bridge | Python stdlib `http.server` | Zero-dependency live bridge (`api_server.py`) |
| IDS Sensor | Suricata 8.x | Multi-threaded packet inspection & `eve.json` alerts |
| LLM | Groq API (`qwen/qwen3.8-27b` / `llama-3.3-70b-versatile`) | Ambiguous-alert reasoning & remediation generation |
| Graph DB | Neo4j 5 (Cypher) | Container topology & blast-radius reachability |
| Message Bus | Redis 7 Pub/Sub | Decoupled inter-agent event backbone |
| Audit Store | MongoDB 7 | Persistent detections, fixes, and incident logs |
| Containers | Docker Compose | 8-container lab & ephemeral `alpine:3.18` sandbox |

---

## 📁 Project Structure

```
swarmsec/
├── web/                         # Standalone deployable React product
│   ├── src/components/          # PipelineFlow, TopologyGraph, PageGuide, Tour, WhySuricata
│   ├── src/pages/               # 8 interactive SOC views
│   ├── src/engine/              # Browser-native port of SwarmSec agents & data
│   ├── vercel.json              # One-click Vercel SPA config
│   └── netlify.toml             # One-click Netlify SPA config
├── agents/                      # 6 autonomous Python agents + helpers
│   ├── detection_agent.py       # Layer 1 rules + Layer 2 LLM detection
│   ├── rule_layer.py            # Regex + sliding-window thresholds
│   ├── graph_context_agent.py   # Neo4j blast-radius analysis
│   ├── remediation_agent.py     # LLM fix generation + template fallback
│   ├── sandbox_agent.py         # 3-gate isolated fix verification
│   ├── deployment_agent.py      # Sanitizer + MONITOR / ENFORCE execution
│   ├── mongo_logger.py          # Audit logging to MongoDB
│   └── load_topology.py         # Neo4j graph initializer
├── attacks/                     # 4 attack simulation scripts + runner
├── docker/
│   ├── docker-compose.yml       # 8-container lab topology
│   └── suricata/rules/local.rules
├── api_server.py                # Optional live MongoDB API bridge
├── dashboard.py                 # Legacy Streamlit dashboard
├── evaluate.py                  # Comparative evaluation generator
├── run_all_agents.sh            # Launches all 6 agents + topology
└── README.md
```

---

## 👨‍💻 Authors

- **Tushar Parihar** — Major Project, JKLU Jaipur (2026)
- **Sarthak Pandit** — Major Project, JKLU Jaipur (2026)

## 📄 License

Developed for academic & educational use as a Major Project (PR1107) and open for security teams to evaluate and extend.
