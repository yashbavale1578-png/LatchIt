<div align="center">

<img src="static/frontend/public/favicon.svg" alt="Latch It! Two-Cloud Clasp Logo" width="84" height="84" />

# Latch It!

### *Calm Jira review & one-slide human sign-off for AI-edited tickets.*

**Built natively on Atlassian Forge for Codegeist 2026 — Software Teams Track**

[![Platform: Atlassian Forge](https://img.shields.io/badge/Platform-Atlassian%20Forge-4a7360?style=flat-square)](https://developer.atlassian.com/platform/forge/)
[![Tests: 20/20 passing](https://img.shields.io/badge/Tests-20%2F20%20passing-4a7360?style=flat-square)](tests/)
[![Zero External Servers](https://img.shields.io/badge/Privacy-Zero%20External%20Servers-436882?style=flat-square)](PRIVACY.md)
[![License: Proprietary Assets](https://img.shields.io/badge/Assets-All%20Rights%20Reserved-9c6429?style=flat-square)](LICENSE)

[**Watch Demo**](https://youtu.be/nXdNOibvIi4) · [**Install in Jira**](https://bit.ly/Atlassianinstall) · [**Codegeist 2026**](https://codegeist2026.devpost.com/) · [**What It Does**](#-what-it-does) · [**Architecture**](#%EF%B8%8F-architecture) · [**Quick Start**](#%EF%B8%8F-quick-start) · [**Rovo Agent**](#-rovo-agent) · [**Security & Legal**](#-security--legal) · [**Team**](#-team)

</div>

---

<p align="center">
  <img src="docs/screenshots/paper-sky-light.png" alt="Latch It! Paper Sky Light Mode" width="49%" />
  <img src="docs/screenshots/quiet-twilight-dark.png" alt="Latch It! Quiet Twilight Dark Mode" width="49%" />
</p>
<p align="center">
  <sub><b>Left:</b> <i>Paper Sky</i> (Day) &nbsp;·&nbsp; <b>Right:</b> <i>Quiet Twilight</i> (Night) — transitions via a circular waterwave reveal from the Day/Night toggle.</sub>
</p>

---

## Why We Built It

Reading real developer reviews across Reddit, Hacker News, G2, and the Atlassian Community revealed two pains colliding in 2026:

1. **AI & automation edits are invisible in Jira.** Bots like Rovo, Copilot, and Jira Automation now raise priorities, move release versions, and rewrite fields automatically — yet teams struggle to tell auditors *what a human actually approved*.
2. **Harsh, cluttered screens burn developers out.** Heavy forms, jarring contrast, and endless tabs make morning ticket triage exhausting — especially for developers sensitive to bright glare or prone to migraines.

**`Latch It!`** solves both in one calm, zero-config Forge app:

> *AI and bots edit your tickets while you sleep. Open `Latch It!` in the morning, see what changed and why, and slide once to lock in human approval.*

---

## What It Does

| Feature | How It Helps |
| :--- | :--- |
| **Calm Review Queue** | Filter cleanly across `Needs review` · `All` · `Done`, stepping instantly with **`J` / `K`**. |
| **`Waiting ↔ Approved` Latch Switch** | Slide (or press **`A`**) to lock in an append-only human sign-off in Forge Storage. **`Undo` (`R`)** and **`Flag` (`F`)** stay one click away. |
| **Calibrated Evidence** | Every automated/AI edit shows *who* changed *what*, *confidence %*, and expandable **“Why flagged”** reasoning. |
| **Plain-English → JQL (`Ctrl+K`)** | Search naturally (*“unreviewed ai changes”*, *“blocked or flagged”*) inside the sky/starry capsule with live JQL translation. |
| **Confluence Release Summary** | Pick your target Confluence space and publish a clean, HTML-escaped audit report in one click (or copy Markdown). |
| **`Latch It! Agent` (Rovo)** | Strictly read-only (`GET`) release auditor answering *“Is PROJ ready to ship?”* with honest confidence and gap disclosures. |
| **One-Time Welcome Tour** | Auto-detects OS theme, asks what to call you, and glides a circular waterwave spotlight across the 4 core features (replayable via `?` or Settings). |
| **Comfort-First Design** | Low-strain *Paper Sky* & *Quiet Twilight* palettes, self-hosted **`Latchit Soft`** font, and original synthesized **`Calm` / `Crisp`** Web Audio notifications. |

<p align="center">
  <img src="docs/screenshots/settings-legal-about.png" alt="Latch It! Settings, Legal, and About Us" width="76%" />
</p>
<p align="center">
  <sub>Searchable Settings drawer with live Day/Night circular waterwave, synthesized sound previews, EULA/Privacy/Terms/Security, and About Us.</sub>
</p>

---

## Architecture

Everything runs natively inside **Atlassian Forge** — zero external servers, zero separate login page, zero data leaving Atlassian Cloud.

```mermaid
flowchart LR
    UI["Custom UI (React 18 + Vite)\nPaper Sky & Quiet Twilight\nSelf-hosted Font & Web Audio"] -->|"@forge/bridge"| R["Forge Resolvers\n(src/index.js)"]
    R --> C["Actor Classifier\n(Human / Auto / AI)"]
    R --> Q["NL → JQL\nTranslator"]
    R --> L["Immutable Ledger\n(@forge/kvs)"]
    R --> CF["Confluence Audit\nPublisher"]
    ROVO["Latch It! Agent\n(Rovo)"] --> A["Read-Only Actions\n(src/actions.js)"]
    A --> C
    A --> L
```

### Key Repository Layout
```text
latchit/
├── manifest.yml              # Forge modules (projectPage, issuePanel, rovo:agent, 3 actions, 7 scopes)
├── src/
│   ├── index.js              # 11 Forge resolver endpoints
│   ├── actions.js            # 3 read-only Rovo Agent actions
│   └── lib/                  # classifier.js, nlToJql.js, ledger.js, confluence.js
├── static/frontend/          # React + Vite + Tailwind v4 Custom UI (Demo Mode fallback outside iframe)
│   ├── public/fonts/         # Self-hosted Latchit Soft (.woff2 / .ttf)
│   ├── public/avatars/       # Team illustrated portraits
│   └── src/sounds.js         # Original synthesized Web Audio engine (Calm & Crisp)
├── tests/                    # backend.test.js (16) + contract.test.js (4)
├── DESIGN.md                 # Paper Sky & Quiet Twilight token specification
└── LICENSE · EULA.md · PRIVACY.md · TERMS.md · SECURITY.md
```

---

## Quick Start

### 1. Run Tests & Local Preview (Standalone Demo Mode)
No Atlassian account required to preview — `@forge/bridge` lazy-loads only inside an Atlassian iframe and falls back seamlessly to realistic local sample data.

```powershell
# Run all 20 backend + frontend/backend contract tests
npm test

# Start standalone preview
Set-Location static/frontend
npm install
npm run dev       # http://localhost:5173/
npm run build     # builds static/frontend/dist/ (~1.4 MB)
```

### 2. Deploy to Atlassian Cloud (Forge)
Requires Node.js 20+ and an [Atlassian Cloud developer site](https://go.atlassian.com/cloud-dev) with Jira & Confluence.

```powershell
npm install -g @forge/cli
forge login       # enter your Atlassian API token
forge register    # replaces app.id placeholder in manifest.yml
forge lint
forge deploy
forge install     # select Jira + your dev site
```

---

## Rovo Agent

**`Latch It! Agent`** uses structured trust-calibrated prompting and 3 strictly read-only (`GET`) actions (`check-sprint-readiness`, `list-unlatched-changes`, `get-ticket-latch-ledger`). Try asking in Jira Rovo chat:

- *“Is `PROJ` ready to ship?”*
- *“List unlatched AI or automation changes in `PROJ`.”*
- *“Show me the Latch ledger for `PROJ-42`.”*

---

## Keyboard Shortcuts

| Key | Action | Key | Action |
| :---: | :--- | :---: | :--- |
| `J` / `K` | Step previous / next task | `S` | Change status |
| `A` | Approve waiting change | `C` | Jump to notes |
| `R` | Undo reversible edit | `Ctrl+K` | Plain-English search |
| `F` | Flag for closer look | `?` | Toggle shortcuts menu |

---

## Challenges & What We Learned

- **Lazy `@forge/bridge` loading:** `@forge/bridge` throws synchronously at module import outside an Atlassian iframe. Dynamically importing it behind `window !== window.parent` unlocked clean standalone previews and split it into its own chunk.
- **High-contrast vs. calm ergonomics:** Building both *Paper Sky* and *Quiet Twilight* while keeping WCAG AA legibility forced deliberate tuning (e.g., matte-black active pills on starry twilight wells and non-synthesized font weights for `Latchit Soft`).
- **Append-only audit semantics:** Reopening an approved change records a new `'reopened'` ledger entry rather than deleting history, preserving a true audit trail.

---

## Security & Legal

- **Zero external egress:** Fonts, icons, illustrations, and Web Audio synthesis are 100% self-hosted inside the bundle.
- **Least-privilege scopes:** `read:jira-work`, `write:jira-work`, `read:jira-user`, `storage:app`, `read:confluence-content.all`, `write:confluence-content`, `read:confluence-space.summary`.
- **Output safety:** Confluence Storage HTML escapes user-controlled values (`src/lib/confluence.js`); external links use `rel="noopener noreferrer"` and `<meta name="referrer" content="no-referrer" />`.
- **Documents:** [LICENSE](LICENSE) · [EULA.md](EULA.md) · [PRIVACY.md](PRIVACY.md) · [TERMS.md](TERMS.md) · [SECURITY.md](SECURITY.md)

*`Latchit Soft` fonts, original synthesized sounds (`sounds.js`), Two-Cloud Clasp logo, and custom artwork are proprietary (All Rights Reserved). `Latch It!` is designed for gentle visual comfort and is not a medical device.*

---

## Team

<div align="center">

| Yash Arun Bavale | Vinay Kumar S |
| :---: | :---: |
| <img src="static/frontend/public/avatars/yash.jpg" alt="Yash Arun Bavale" width="96" height="96" /> | <img src="static/frontend/public/avatars/vinay.jpg" alt="Vinay Kumar S" width="96" height="96" /> |
| **Research, Design & Frontend** | **Research Strategy & Backend** |
| RV University, Bangalore · 2nd Sem | RV University, Bangalore · 2nd Sem |
| [LinkedIn](https://www.linkedin.com/in/yash-arun-bavale-624876389/) · [GitHub](https://github.com/yashbavale1578-png) · [Instagram](https://www.instagram.com/myselfscorpios?evlk=MWRjMnpoN3RnYmsxNg==) | [LinkedIn](https://www.linkedin.com/in/vinay-kumar-s-177542299/) · [GitHub](https://github.com/mrsparkle100) · [Instagram](https://www.instagram.com/vinay_tales?jplx=bzJpMWxzdHJmMHYx) |

</div>

<br />

<div align="center">
  <sub>Built with calm care for <b>Atlassian Codegeist 2026</b> — <i>Build with context. Ship with confidence.</i></sub>
</div>
