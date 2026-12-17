# ChaloGhar — Stitch Export Bundle (`stitch-export/`)

This folder packages the **ChaloGhar** UI, design tokens, visual assets, and standalone HTML screen snapshots so you can bring the project into **Google Stitch** (`stitch.withgoogle.com`).

> **Note on Google Stitch imports:** Stitch does not import a full multi-file React/TypeScript folder directly. Instead, it works best with `design.md` (design system rules), standalone HTML/Tailwind screen snippets, screenshots of those screens, and targeted Stitch prompts.

---

## Folder Contents

- **`design.md`** — Complete design system specification (colors, typography, glassmorphism rules, component specs, solver rules, and code reference).
- **`tokens.json`** — Structured JSON design tokens (palette, fonts, radii, shadows, car accent strips).
- **`stitch-prompts.md`** — Ready-to-copy prompts tailored for generating/recreating each ChaloGhar screen in Stitch.
- **`screens/`** — Standalone static HTML + Tailwind CSS files (open directly in any browser to screenshot or attach to Stitch):
  - `01-convoy-dashboard.html` — Convoy dispatch board (`Convoy` tab)
  - `02-live-route-map.html` — Interactive route map & stop sidebar (`Live Map` tab)
  - `03-guests-and-fleet.html` — Searchable Guest Directory & Fleet Roster (`Guests & Fleet` tab)
- **`assets/`** — Brand logo crest (`chaloghar-logo.jpg`) and the 5 fleet vehicle photos referenced by the HTML screens.

---

## How to Upload / Recreate in Google Stitch

1. **Apply the Design System:** Upload or paste **`design.md`** (or `tokens.json`) as context in your Stitch project so Stitch follows ChaloGhar's exact midnight-charcoal, ivory (`#fdf6e9`), and marigold-gold (`#f5b942`) theme.
2. **Import Screens:**
   - Open any file in **`screens/`** in your browser and take a full-page screenshot, **or** attach the `.html` file directly in Stitch.
   - Use the matching prompt from **`stitch-prompts.md`** (e.g., *"Create a new screen based on the attached HTML and design.md, keeping the exact layout, glassmorphism cards, and colors."*).
3. **Export Back Out:** Once refined in Stitch, you can export updated screens to Figma or re-export an updated `design.md`.
