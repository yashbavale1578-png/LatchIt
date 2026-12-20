# Latchit — Design System (`Paper Sky & Quiet Twilight`)

**Mode:** Operate (calm, cozy, low-strain developer review workspace)
**Core feeling:** A quiet desk under a warm morning window — and a gentle starry sky when working late.
**Source of truth:** All 6 user-approved tactile paper-cut reference assets.

## 1. Color System (Psychologically Calm, Zero Extremes)

Pure `#FFFFFF`, pure `#000000`, and neon accents are banned.

| Semantic Token | Light — *Paper Sky* (Default) | Dark — *Quiet Twilight* | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F2F2E9` | `#1D262E` | Primary outer canvas |
| `--bg-sidebar` | `#ECECE2` | `#182028` | Gentle secondary layer for queue |
| `--bg-surface` | `#F8F7F1` | `#24303B` | Raised soft ticket cards, panels, modals |
| `--bg-surface-hover` | `#FDFCF8` | `#2A3743` | Subtle lift/highlight on hover |
| `--bg-knob` | `#F6F2E7` | `#D7E0E8` | Tactile cream / moon-pearl sliding knobs & pills |
| `--bg-knob-approved` | `#F6F2E7` | `#E1EAE6` | Knob tint when locked/approved |
| `--sky-well` | `#BBD2DD` | `#16202A` | Recessed sky/night capsule well |
| `--sky-well-top` | `#A9C5D5` | `#121B24` | Soft top inner gradient of sky well |
| `--sage-well` | `#B2C9BA` | `#47645F` | Recessed approved/latched well |
| `--sage-well-top` | `#9FB9A8` | `#3B5550` | Soft top inner gradient of sage well |
| `--cloud-back` | `#E2ECF1` | `#2A3947` | Rear paper-cut cloud layer |
| `--cloud-front` | `#F4F1E8` | `#364655` | Front paper-cut cloud layer |
| `--hill-back` | `#B7CCB8` | `#4E6C65` | Rear hill in empty-state diorama |
| `--hill-front` | `#98B59B` | `#3C5852` | Front hill in empty-state diorama |
| `--sun-gold` | `#F9CE73` | `#E5C16E` | Warm buttercup sun & clasp pin |
| `--ink-primary` | `#2A363D` | `#E6ECF0` | Titles, body text (`>= 10:1` AA/AAA) |
| `--ink-secondary` | `#52636D` | `#A6B4C0` | Supporting copy (`>= 5.5:1` AA) |
| `--ink-muted` | `#62727C` | `#8E9DA9` | Quiet timestamps & metadata (`>= 4.5:1` AA) |
| `--ink-on-well` | `#3D5563` | `#D7E0E8` | Text inside recessed sky/sage wells |
| `--accent-sage` | `#4A7360` | `#80B09B` | Primary approval action / active lock |
| `--accent-ochre` | `#A66D31` | `#E2B26B` | Gentle pending dot / warning |
| `--accent-clay` | `#A4524C` | `#DC8983` | Soft blocked / revert / flag cue |
| `--accent-slate` | `#456982` | `#92B6CF` | Subtle AI/Bot actor text |
| `--line-hairline` | `rgba(42, 54, 61, 0.09)` | `rgba(230, 236, 240, 0.08)` | Whisper divider inside open lists |
| `--line-well` | `rgba(42, 54, 61, 0.12)` | `rgba(230, 236, 240, 0.12)` | Crisp subtle capsule edge |

## 2. Elevation & Tactile Paper-Cut Depth

- **Recessed wells** (Search bar, Latch switch, Day/Night toggle, Segmented tabs): soft top inner shadow (`inset 0 2px 6px rgba(34, 48, 59, 0.16)`) + whisper bottom highlight (`0 1px 0 rgba(255, 255, 255, 0.65)` in light).
- **Raised knobs & ticket cards**: soft offset warm shadow (`0 4px 12px rgba(38, 48, 52, 0.08), 0 1px 2px rgba(38, 48, 52, 0.05)`) — **never** neon glow or heavy 1px nested card cages.
- **Radii**: `9999px` full pill for tactile wells/knobs/badges; `16px` for soft ticket cards and review container; `20px` for modals/drawers/diorama card.

## 3. Typography & Calm Spacing

- **UI Sans**: `"Inter", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` — comfortable weights `400 / 500 / 600` only.
- **Monospace**: `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace` — strictly for issue keys, JQL queries, and code diffs.
- **Scale**: Title `22px`, Section `14px`, Body `14.5px` (`line-height: 1.65`, measure `<= 68ch`), Queue title `13.5px`, Meta/Caption `12px` floor. Tabular numerals on all counts.

## 4. Signature Asset Components

1. **Two-Cloud Clasp Logo (Asset #6)**: Cream + Eucalyptus Sage interlocking paper-cut clouds with Buttercup Gold clasp pin (Night: Moon-Silver + Pine-Sage on Starry Twilight). Gently closes on `"All caught up!"`.
2. **Day/Night Toggle (Asset #1)**: Buttercup sun + layered clouds ↔ Silver cratered moon + twinkling constellations. **Drives a circular waterwave theme reveal** originating at the exact click point via View Transitions API `clip-path: circle()`.
3. **Search Bar (Asset #2)**: Recessed sky/starry capsule with tucked paper clouds and raised circular arrow button (`Ctrl+K` live Plain-English → JQL).
4. **`Waiting` ↔ `Approved` Latch Switch (Asset #3)**: Raised circular padlock sliding left→right smoothly from sky/twilight (`Waiting`, unlocked) to soft sage/pine (`Approved`, locked).
5. **Segmented Pill Switchers (Asset #4)**: `Needs review | All | Done` and `Overview | Related | Comments` with gliding cream/pearl pill.
6. **Ticket Cards & `"All caught up!"` Diorama (Asset #5)**: Pillowy 2-line cards (zero pill clutter) + circular paper-cut rolling-hills window with sun/clouds (Light) or crescent moon/stars (Dark).

## 5. Motion Principles (Emil Kowalski + Tactile Calm)

- **Keyboard stepping (`J`/`K`)**: Instant (`0ms` transition) for zero lag.
- **Latch switch slide & pill glide**: `260ms cubic-bezier(0.23, 1, 0.32, 1)` (smooth, grounded, no cartoon bounce).
- **Circular waterwave theme transition**: `680ms cubic-bezier(0.22, 1, 0.36, 1)` expanding `clip-path: circle()` from toggle center via `document.startViewTransition` (graceful crossfade fallback + `@media (prefers-reduced-motion: reduce)` opacity fade).
- **Button press**: subtle `scale(0.97)` over `140ms`.
