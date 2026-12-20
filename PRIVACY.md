# Privacy Policy — Latch It!

**Effective Date:** December 21, 2026  
**Data Controllers / Developers:** Yash Arun Bavale & Vinay Kumar S

> *Note: Standard hackathon policy reflecting the exact runtime architecture of Latch It!. Review with legal counsel before commercial launch.*

## 1. Zero External Servers & No Data Selling
- **Latch It!** runs entirely on **Atlassian Forge** inside Atlassian Cloud.
- We do **not** operate external backend servers, sell personal data, run advertising trackers, or share Jira/Confluence data with third-party analytics services.

## 2. Data Processed
When installed in Jira Cloud, **Latch It!** processes only the minimum data needed to display and record human reviews:
- **Jira work items, changelogs, transitions, and comments** (to classify Human vs. Automation vs. AI edits and show evidence signals)
- **Atlassian account display name & ID** (to record `"Reviewed by"` sign-offs inside the append-only Forge Storage ledger)
- **Confluence space & page metadata** (only when you explicitly export a Release Summary)
- **Local browser preferences (`localStorage`)** — preferred nickname, role, theme (`Paper Sky` / `Quiet Twilight`), sound profile (`Calm` / `Crisp` / `Muted`), volume, default tab, motion preference, and onboarding completion flag. None of these leave your browser.

## 3. Forge Permission Scopes (Least Privilege)
- `read:jira-work`, `write:jira-work`, `read:jira-user` — view/transition tickets, post notes, and read actor types
- `storage:app` — store append-only Latch review ledger entries inside Atlassian-hosted Forge Storage
- `read:confluence-content.all`, `write:confluence-content`, `read:confluence-space.summary` — list spaces and publish Release Summary pages only on user action

## 4. Data Retention & Deletion
- Browser preferences can be cleared anytime via your browser settings or **Settings → Reset sample data** (in Demo Mode).
- Uninstalling **Latch It!** from an Atlassian site removes active app access; Forge-hosted app data follows Atlassian Cloud retention policies.
