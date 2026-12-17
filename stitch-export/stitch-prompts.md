# Ready-to-Use Google Stitch Prompts for ChaloGhar

Attach `design.md` (and optionally the matching file from `screens/`) when running each prompt in Stitch.

---

## Prompt 1 — Convoy Dispatch Board (Screen 1)
> Create a desktop web dashboard (1440px wide) for **ChaloGhar — Drama-Free Family Convoy Solver** using the exact colors, Playfair Display + Plus Jakarta Sans + JetBrains Mono fonts, and dark glassmorphism tokens in `design.md` (and the layout from `screens/01-convoy-dashboard.html`).
> - Top sticky 3-zone header: circular golden moon-and-car crest logo + `ChaloGhar` serif wordmark + `Winter Wedding` pill selector on the left; 3-tab switcher (`Convoy` active in gold, `Live Map`, `Guests & Fleet`) in the center; `Auto-Assign` (primary gold) and `AI Paste` (gold outline) buttons on the right.
> - 4 KPI cards across the top (`18 Guests`, `5 Active Cars`, `0 Overflow`, and a glowing emerald circular SVG `100% Peace` gauge).
> - Departure progress bar with `+ Guest`, `+ Car`, `Copy All`, `Reset` action buttons, followed by 3 Chaos Simulator pill buttons (`+ Late Uncle`, `Flat Tire`, `New Feud`) and Drop Stop filter pills (`All Stops`, `Hotel Taj`, `Grand Palace`, `Railway Station`, `Airport`).
> - 3-column grid of vehicle glass cards, each featuring an `h-28` realistic car photo header with a unique colored top accent strip (Gold, Teal, Coral, Indigo, Emerald), status flip badge (`Ready` / `Boarding` / `Departed`), glowing Seat & Trunk progress bars, guest chips with drop stop + bag count + Front Seat badges, and a `Copy Slip` WhatsApp footer button.

---

## Prompt 2 — Live Convoy Route Map (Screen 2)
> Create the **Live Map** tab screen for **ChaloGhar** following `design.md` and `screens/02-live-route-map.html`.
> - Same sticky 3-zone header with `Live Map` active in marigold gold.
> - 2-column split layout (`1.65fr / 1fr`): left side has a dark midnight interactive vector route map (`#0d141d`) with a glowing blue live GPS venue pin, `"Use My Location"` button, zoom controls, glowing golden Drop Stop nodes (`Hotel Taj`, `Grand Palace`, `Railway Station`, `Airport`), and animated dashed curved route lines colored per vehicle (`#f5b942`, `#2dd4bf`, `#fb923c`, `#818cf8`, `#34d399`).
> - Right side has a glassmorphic `Stops & Dispatched Cars` sidebar listing stops, distance/ETA, assigned cars with clickable status badges, and an `"Inspect Cars in Convoy"` action button.

---

## Prompt 3 — Guests & Fleet Directory (Screen 3)
> Create the **Guests & Fleet** tab screen for **ChaloGhar** following `design.md` and `screens/03-guests-and-fleet.html`.
> - Same sticky 3-zone header with `Guests & Fleet` active.
> - Top toolbar card with a wide search input (`Search guests, families, stops, cars, or drivers...`) and 3 buttons (`+ Add Guest`, `+ Add Car`, `AI Paste Message`).
> - `Fleet Vehicles` section with a 2-column grid of vehicle rows showing car thumbnail photos, model, driver/gate, seat & trunk counters, status badge, Edit, and Delete buttons.
> - `Guest Directory` section with filter pills (`All`, `Front Seat`, `Has Feud`, `Overflow`) and a 2-column grid of guest cards displaying name, family, drop stop, bag count, assigned car, `Front Seat` amber tag, `Avoids ...` rose feud tag, and Edit/Delete icons.
