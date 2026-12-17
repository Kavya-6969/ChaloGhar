# ChaloGhar — Design Specification & Code Reference (`design.md`)

> **Drama-Free Family Convoy & Ride Solver**  
> React 19 + TypeScript + Tailwind CSS v4 + Vite SPA

---

## 1. Visual Identity & Aesthetic Direction

ChaloGhar blends **Royal Indian Winter Wedding Night** warmth with crisp, high-contrast SaaS operational clarity so event coordinators can assign vehicles, prevent family feuds, guarantee elder front seats, monitor live dispatch status, and copy formatted WhatsApp slips in seconds.

### Event-Aware Atmosphere
- **Winter Wedding (Default):** Fixed blurred celebratory backdrop (`/winter-wedding-bg.svg`) with warm golden chandelier bokeh (`radial-gradient`), drifting ambient amber orbs, and a deep charcoal scrim (`bg-[#101018]/80`) for high text contrast.
- **All-Season Modes (`Festival Dinner`, `Family Picnic / Trip`, `Reunion / Birthday`, `Custom Event`):** Clean midnight teal-slate gradient (`from-[#0b1218] via-[#0f171f] to-[#111923]`) with subtle drifting gold and teal ambient glow orbs.
- **Brand Crest Logo:** Circular metallic-gold emblem featuring a crescent moon, snowflakes, winding ribbon road, and golden MPV (`src/assets/images/chaloghar_dark_logo_1797506897087.jpg`, favicon `/chaloghar-logo.jpg`) framed in a `#121622` circular badge with a `#f5b942/50` border.

---

## 2. Design System Tokens

### 2.1 Color Palette

| Token / Role | Hex / Value | Usage |
| :--- | :--- | :--- |
| **Background Canvas** | `#0b1117` / `#101018` | Base viewport & dark wedding scrim |
| **Header Surface** | `#121622` (80% alpha + `backdrop-blur-xl`) | Top 3-zone sticky navigation bar |
| **Elevated Glass Card** | `#151c24` (75–78% alpha + `backdrop-blur-xl`) | Car cards, stat tiles, route map, roster sections |
| **Inset Control Well** | `#0d141d` / `#0c111a` | Inputs, search bar, guest rows, capacity track wells |
| **Primary Heading (Ivory)** | `#fdf6e9` | Page titles, vehicle names, modal headings |
| **Secondary Text (Champagne Sand)** | `#d6c7b2` | Subtitles, driver/gate metadata, stop labels |
| **Primary Accent (Marigold Gold)** | `#f5b942` → `#eab308` | Primary CTA buttons, active tabs, stop markers |
| **Ready / Valid State (Emerald)** | `#10b981` (`emerald-400`/`500`) | `100% Peace` gauge, `Ready` car badge, `0 Conflicts` |
| **Boarding State (Amber)** | `#f59e0b` (`amber-400`/`500`) | `Boarding` status badge, near-full progress bars |
| **Departed State (Sky)** | `#38bdf8` (`sky-400`/`500`) | `Departed` lock badge, departure progress track |
| **Alert / Disabled / Feud (Rose)** | `#f43f5e` (`rose-400`/`500`) | `Drama Alert!`, overloaded trunk/seats, feud badges |

### 2.2 Per-Car Top Accent Strip Tokens (`CAR_ACCENTS`)

Each card in the 3-column convoy grid cycles through five top-edge gradient strips and matching route-line colors:

1. **Gold:** `#f5b942` (`from-amber-300 via-yellow-400 to-amber-500`)
2. **Teal:** `#2dd4bf` (`from-teal-300 via-cyan-400 to-emerald-400`)
3. **Coral:** `#fb923c` (`from-orange-300 via-rose-400 to-amber-400`)
4. **Indigo:** `#818cf8` (`from-indigo-300 via-violet-400 to-sky-400`)
5. **Emerald:** `#34d399` (`from-emerald-300 via-teal-400 to-green-400`)

### 2.3 Typography (`index.html` + `src/index.css`)

| Role | Font Family | Weights | Usage |
| :--- | :--- | :--- | :--- |
| **Display (`--font-display`)** | `Playfair Display`, Georgia, serif | `600`, `700`, `800` | `h1`, `h2`, `h3` section & brand headings |
| **UI Sans (`--font-sans`)** | `Plus Jakarta Sans`, system sans | `400`, `500`, `600`, `700` | Body copy, buttons, guest chips, navigation |
| **Mono (`--font-mono`)** | `JetBrains Mono`, monospace | `500`, `600` | `tabular-nums` seat/trunk meters, car labels, GPS coords |

### 2.4 Glassmorphism & Elevation Recipe

```css
/* Standard Interactive Glass Card */
bg-[#151c24]/78 backdrop-blur-xl
border border-amber-400/20 border-t-amber-300/35
shadow-[0_8px_32px_rgba(0,0,0,0.45)]
hover:-translate-y-1 hover:border-amber-400/45 transition-all duration-200
```

---

## 3. Information Architecture & Screen Flows

### 3.1 Sticky 3-Zone Top Bar (`src/App.tsx`)
1. **Left Zone:** Circular gold crest logo (`48×48` / `52×52px`), `ChaloGhar` serif wordmark, compact `Event Type` pill selector (+ inline custom occasion input when `Custom Event` is chosen).
2. **Center Zone (3-Tab Switcher):** `Convoy` | `Live Map` | `Guests & Fleet`.
3. **Right Zone (Primary CTAs):** `Auto-Assign` (primary marigold gradient) and `AI Paste` (gold outline trigger for WhatsApp message parsing).

### 3.2 Tab 1 — `Convoy` (Dispatch Board)
- **4 KPI Stat Cards:** Total Guests, Active Cars, Overflow / Unassigned, and an animated **SVG Peace Score Ring** (`100% Peace` in emerald vs pulsing rose `Drama Alert!`).
- **Quick-Actions & Departure Progress Bar:**
  - Departure progress bar (`Departed Guests / Total Guests`) synced live when any car flips status.
  - Compact toolbar buttons: `+ Guest`, `+ Car`, `Copy All`, `Reset`.
- **Chaos Simulator Strip:** 3 stress-test triggers (`+ Late Uncle`, `Flat Tire`, `New Feud`) demonstrating real-time partial reshuffling while locking `Departed` cars.
- **Stop Filter Bar:** `All Stops` + dynamic chips for every Drop Stop (including custom stops added by users or AI parser).
- **3-Column Vehicle Grid (`CarCard.tsx`):**
  - `h-28` vehicle photo banner with dark gradient fade, accent top strip, car label/model, driver & gate, status flip pill (`Ready` → `Boarding` → `Departed`), and `Edit Car` button.
  - Thick glowing gradient progress bars for **Seats** (`used / capacity`) and **Trunk** (`bags / capacity`).
  - Interactive `GuestChip` list showing family surname, drop stop badge, bag count, elder `Front Seat` indicator, and feud warnings; clicking any chip opens `GuestModal`.
  - `Copy Slip` button generating formatted WhatsApp departure slips scoped to the active Event Type.
- **Overflow / Unassigned Tray:** Appears whenever capacity constraints leave guests unassigned, allowing instant manual reassignment or editing.

### 3.3 Tab 2 — `Live Map` (`LiveRouteMap.tsx`)
- **Offline-Safe Interactive Dark SVG City Map:** Works reliably without external tile dependencies.
- **Live Venue GPS Pin:** `"Use My Location"` calls `navigator.geolocation` to drop a pulsing blue venue pin with live lat/lng readout.
- **Interactive Drop Stop Markers:** Glowing golden nodes for `Hotel Taj`, `Grand Palace`, `Railway Station`, `Airport`, plus auto-positioned coordinates for any custom stops.
- **Animated Curved Route Lines (`.route-flow`):** Color-matched per car (`CAR_ACCENTS`) connecting the venue to assigned stops.
- **Stops & Dispatched Cars Sidebar:** Clicking a map pin or stop card filters dispatched vehicles, toggles status (`Ready`/`Boarding`/`Departed`), or jumps back to the `Convoy` tab filtered to that stop.

### 3.4 Tab 3 — `Guests & Fleet` (`GuestsFleetView.tsx`)
- Unified live search bar across guest names, families, stops, car labels, models, and drivers.
- Filter pills (`All`, `Front Seat`, `Has Feud`, `Overflow`).
- Fleet roster grid with vehicle thumbnails, seat/trunk stats, status flip, Edit, and Delete actions.
- Guest directory grid with luggage counts, assigned car badges, front-seat/feud pills, Edit, and Delete actions.

### 3.5 Modals
- **`GuestModal.tsx`:** Editable datalist/text inputs for custom `Family Group` and `Drop Stop`, numeric `0–10` luggage stepper, `Needs Front Seat` toggle, car assignment selector, and reciprocal `Avoid / Off-Limits Guests` checklist.
- **`CarModal.tsx`:** Full vehicle editor (label, model name, driver, gate, seat/trunk capacity, status) + custom photo URL input, local image upload (`FileReader`), and `"Use Default"` photo reset.
- **`AiMessageModal.tsx`:** Paste raw WhatsApp messages; uses `@google/genai` REST/JSON extraction when a Gemini API key is provided in memory/`localStorage`, or falls back seamlessly to a local NLP/regex parser (`src/solver/messageParser.ts`) in Demo Mode.

### 3.6 Responsive Layout & Breakpoints
- **Container:** Centered `max-w-7xl` (`1280px`) with `px-4 sm:px-6`.
- **Header:** Stacks cleanly on `< lg` (`flex-col`) and aligns horizontally into 3 balanced zones on `lg+` (`lg:flex-row lg:items-center lg:justify-between`).
- **KPI Grid:** `grid-cols-2 lg:grid-cols-4` with the SVG Peace Score ring inside the 4th card.
- **Convoy Vehicle Grid:** `grid-cols-1 md:grid-cols-2 xl:grid-cols-3` (`gap-5`).
- **Live Map View:** `lg:grid-cols-[1.65fr_1fr]` split between interactive dark SVG map canvas and Stops & Dispatched Cars sidebar.
- **Guests & Fleet Roster:** `grid-cols-1 md:grid-cols-2` for both fleet vehicle rows and guest cards.

### 3.7 Initial Fleet & Constraint Dataset (`src/data/mockConvoy.ts`)
- **5 Default Vehicles (26 total seats, 16 trunk bags):**
  - `Car 1` — Innova Crysta (Rajesh Sharma · Gate 1 · 6 seats / 4 bags)
  - `Car 2` — Innova Hycross (Vikram Patel · Gate 2 · 6 seats / 4 bags)
  - `Car 3` — Maruti Ertiga (Suresh Verma · Gate 1 · 5 seats / 3 bags)
  - `Car 4` — Honda City Sedan (Amit Gupta · Gate 3 · 4 seats / 2 bags)
  - `Car 5` — Mahindra XUV700 (Karan Mehta · Gate 2 · 5 seats / 3 bags)
- **18 Initial Guests across 4 Families & 4 Stops:**
  - Families: `Sharma` (5), `Verma` (5), `Patel` (4), `Mehta` (4)
  - Stops: `Hotel Taj`, `Grand Palace`, `Railway Station`, `Airport`
  - Built-in Constraints: 4 elders needing front seats (`Dadi Shanta`, `Nanaji Harish`, `Dadaji Mohan`, `Bua Kamla`) + 2 reciprocal feud pairs (`Uncle Ramesh ↔ Uncle Mahesh`, `Cousin Kabir ↔ Cousin Rhea`).
- **Chaos Simulator Reserves (`LATE_UNCLE_GUESTS`):** 3 late-arriving guests (`Tauji Brijesh`, `Taiji Rekha`, `Cousin Aryan`) adding 4 extra bags.

---

## 4. Project File Map

```text
├── index.html                        # Google Fonts, metadata, dark favicon (/chaloghar-logo.jpg)
├── public/
│   ├── chaloghar-logo.jpg            # Dark-matched gold crest favicon
│   └── winter-wedding-bg.svg         # Blurred royal wedding backdrop asset
└── src/
    ├── index.css                     # Tailwind v4 @theme fonts + orb/route/sparkle keyframes
    ├── types/convoy.ts               # Core domain types (Car, Guest, CarValidation, SolverResult)
    ├── data/
    │   ├── mockConvoy.ts             # 5 default cars, 18 initial guests, 3 late-uncle chaos guests
    │   └── carPhotos.ts              # Static Vite ES imports mapping models -> realistic car photos
    ├── solver/
    │   ├── convoySolver.ts           # Hard constraint validator, full solver, locked-car reshuffler, WhatsApp formatter
    │   └── messageParser.ts          # Gemini JSON extractor + local regex/NLP Demo Mode fallback
    ├── components/
    │   ├── CarCard.tsx               # Photo banner, accent strip, glowing meters, guest chips, WhatsApp slip copy
    │   ├── GuestChip.tsx             # Guest pill with stop, luggage, front-seat, and feud metadata
    │   ├── DramaBar.tsx              # Chaos simulator action bar (+ Late Uncle, Flat Tire, New Feud)
    │   ├── LiveRouteMap.tsx          # Interactive dark SVG route map + geolocation pin + stop sidebar
    │   ├── GuestsFleetView.tsx       # Searchable Guest Directory & Fleet Roster management tab
    │   ├── GuestModal.tsx            # Add/Edit Guest modal with custom family/stop inputs & feud checklist
    │   ├── CarModal.tsx              # Add/Edit Car modal with photo URL / file upload & preview
    │   └── AiMessageModal.tsx        # AI WhatsApp Message Parser modal with Demo Mode fallback
    └── App.tsx                       # Root state, 3-tab shell, KPI Peace Score ring, chaos & modal handlers
```

---

## 5. Key Source Code Reference

### 5.1 Design Tokens & Keyframe Animations (`src/index.css`)

```css
@import "tailwindcss";

@theme {
  --font-display: "Playfair Display", Georgia, serif;
  --font-sans: "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;
}

@layer base {
  body {
    font-family: var(--font-sans);
    background-color: #0b1117;
    color: #fdf6e9;
  }

  h1, h2, h3 {
    font-family: var(--font-display);
  }
}

@keyframes route-dash {
  to {
    stroke-dashoffset: -28;
  }
}

.route-flow {
  animation: route-dash 1.4s linear infinite;
}
```

### 5.2 Domain Data Model (`src/types/convoy.ts`)

```ts
export type FamilyGroup = string;
export type DropStop = string;
export type CarStatus = 'Ready' | 'Boarding' | 'Departed' | 'Disabled';

export interface Car {
  id: string;
  label: string;
  name: string;
  driver: string;
  gate: string;
  seatCapacity: number;
  trunkCapacity: number;
  status: CarStatus;
  photoUrl?: string;
}

export interface Guest {
  id: string;
  name: string;
  familyGroup: FamilyGroup;
  dropStop: DropStop;
  luggageSize: number;
  needsFrontSeat: boolean;
  avoidGuestIds: string[];
  isLateAddition?: boolean;
}

export interface CarConflict {
  type: 'seats' | 'luggage' | 'frontSeat' | 'feud' | 'disabled';
  message: string;
}

export interface CarValidation {
  isValid: boolean;
  conflicts: CarConflict[];
  seatsUsed: number;
  luggageUsed: number;
  frontSeatCount: number;
  distinctStops: DropStop[];
}
```

### 5.3 Hard Constraint Validator (`src/solver/convoySolver.ts`)

```ts
export function hasFeud(a: Guest, b: Guest): boolean {
  return (
    a.id !== b.id &&
    (a.avoidGuestIds.includes(b.id) || b.avoidGuestIds.includes(a.id))
  );
}

export function validateCar(car: Car, assignedGuests: Guest[]): CarValidation {
  const conflicts: CarConflict[] = [];
  const seatsUsed = assignedGuests.length;
  const luggageUsed = assignedGuests.reduce((sum, g) => sum + g.luggageSize, 0);
  const frontSeatCount = assignedGuests.filter((g) => g.needsFrontSeat).length;
  const distinctStops = Array.from(
    new Set(assignedGuests.map((g) => g.dropStop))
  ) as DropStop[];

  if (car.status === 'Disabled' && seatsUsed > 0) {
    conflicts.push({ type: 'disabled', message: 'Car is disabled' });
  }
  if (seatsUsed > car.seatCapacity) {
    conflicts.push({
      type: 'seats',
      message: `Seats exceeded (${seatsUsed}/${car.seatCapacity})`,
    });
  }
  if (luggageUsed > car.trunkCapacity) {
    conflicts.push({
      type: 'luggage',
      message: `Trunk overloaded (${luggageUsed}/${car.trunkCapacity})`,
    });
  }
  if (frontSeatCount > 1) {
    conflicts.push({
      type: 'frontSeat',
      message: `${frontSeatCount} elders need front seat (max 1)`,
    });
  }

  for (let i = 0; i < assignedGuests.length; i++) {
    for (let j = i + 1; j < assignedGuests.length; j++) {
      if (hasFeud(assignedGuests[i], assignedGuests[j])) {
        conflicts.push({
          type: 'feud',
          message: `Feud: ${assignedGuests[i].name} ↔ ${assignedGuests[j].name}`,
        });
      }
    }
  }

  return {
    isValid: conflicts.length === 0,
    conflicts,
    seatsUsed,
    luggageUsed,
    frontSeatCount,
    distinctStops,
  };
}
```

### 5.4 Vehicle Photo Resolver (`src/data/carPhotos.ts`)

```ts
import { Car } from '../types/convoy';
import hondaCityImg from '../assets/images/car_honda_city_1797505759999.jpg';
import innovaCrystaImg from '../assets/images/car_innova_crysta_1797505759964.jpg';
import innovaHycrossImg from '../assets/images/car_innova_hycross_1797505760832.jpg';
import mahindraXuv700Img from '../assets/images/car_mahindra_xuv700_1797505761868.jpg';
import marutiErtigaImg from '../assets/images/car_maruti_ertiga_1797505760076.jpg';

export const CAR_PHOTO_MAP: Record<string, string> = {
  'innova crysta': innovaCrystaImg,
  'innova hycross': innovaHycrossImg,
  'maruti ertiga': marutiErtigaImg,
  'honda city': hondaCityImg,
  'mahindra xuv700': mahindraXuv700Img,
  default: innovaCrystaImg,
};

export function getCarPhotoUrl(car: Pick<Car, 'name' | 'photoUrl'>): string {
  const custom = car.photoUrl?.trim();
  if (custom) return custom;
  const lower = car.name.trim().toLowerCase();
  for (const [keyword, url] of Object.entries(CAR_PHOTO_MAP)) {
    if (keyword !== 'default' && lower.includes(keyword)) return url;
  }
  return CAR_PHOTO_MAP.default;
}
```

---

## 6. Importing Into Figma (`.fig` Note)

Native `.fig` files use Figma's proprietary binary Kiwi schema and cannot be exported without Figma's runtime. To bring this live UI into Figma as editable vector layers:

1. Copy the running app URL (`Development App URL` or `Shared App URL`).
2. In Figma, run a URL-to-Figma importer plugin (such as **html.to.design**) on each of the three tabs (`Convoy`, `Live Map`, and `Guests & Fleet`) at `1440px` desktop and `390px` mobile widths.
3. Map the color and typography tokens from **Section 2** into Figma Local Variables & Text Styles, then use `File → Save local copy...` inside Figma to save a native `.fig` file.
