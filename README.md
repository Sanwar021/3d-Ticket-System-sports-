# Northlight Park — 3D Football & Cricket Stadium Ticket Booking

An interactive 3D stadium ticket-booking platform for **Northlight Park**, built with **React, Vite, TypeScript, Three.js, React Three Fiber, Drei, React Postprocessing, GSAP, Zustand, and Tailwind CSS**.

All stadium architecture, playing surfaces, seating, LED ribbons, roof trusses, floodlights, and surroundings are generated programmatically with Three.js — no external 3D models are used.

## Features

- **Multi-Sport Dynamic Stadium (Football & Cricket)**
  - **Football**: Regulation FIFA-proportioned pitch (`105m × 68m`), mowed alternating grass stripes, halfway line, center circle, penalty/goal areas, corner arcs & flags, netted goals, technical dugouts, and LED perimeter advertising boards.
  - **Cricket**: Lush oval outfield with concentric mowed rings, inner 30-yard dashed circle, boundary rope, glowing perimeter cushions, central 22-yard clay pitch, batting/bowling/return creases, 3 wickets with glowing bails at both ends, and dual sightscreens.
- **Architectural Nighttime Stadium (`Northlight Park`)**
  - Superellipse dual-tier bowl with VIP hospitality glass suite band, stepped concrete risers, radial stair aisles, glowing vomitory tunnels, and ribbed exterior facade.
  - **10,268 individual instanced seats** rendered via a single `InstancedMesh` draw call (teal primary seating, gold/slate Club VIP leather seating, and white-seat **`NORTHLIGHT`** mosaic across the North Upper Stand).
  - Continuous 360° scrolling **LED ribbon** synchronized to the active event and teams.
  - Cantilevered roof with translucent skylight inner ring, 32 radial steel trusses, integrated LED floodlight arrays, and 4 sculpted corner light masts.
  - Surrounding venue with a glowing pink/magenta-lit South Entrance Plaza, grand canopy gates, ring road, parking aprons, ~120 instanced vehicles, street lamps, and landscaped trees.
- **Cinematic GSAP Camera Flow**
  - **Stadium Overview**: Slow aerial orbit drift with hover section highlighting and cursor-tracking tooltip.
  - **Section View**: Smooth flight to the selected stand showing mint-green available seats, dimmed sold seats, reserved seats, and amber basket seats.
  - **Individual Seat View**: Spectator eye-height perspective looking toward the pitch center with clamped in-place drag-to-look (stays anchored to the seat).
- **Complete Ticketing & Mock Checkout Workflow**
  - Structured JSON mock data (`events.json`, `stadium.json`, `tickets.json`) with 4 fictional events (2 Football, 2 Cricket) and 28 bookable sections.
  - Live availability rechecks, duplicate-seat prevention, adjacent seat stepper, basket drawer with subtotal/service/facility fee calculation, mock checkout, digital match-pass confirmation with reference code, and session seat locking.
  - Responsive frosted-glass UI (`TopBar`, `BottomBar`, `QuickSectionPicker`, `SeatDetailCard`, `SectionTooltip`, `EventSelectorModal`, `BasketDrawer`, `BookingConfirmation`) with fullscreen toggle and `Escape` navigation shortcut.

## Getting Started

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173/` in a WebGL-capable browser.

### Scripts

- `npm run dev` — Start the Vite development server
- `npm run build` — Type-check (`tsc -b`) and build production bundle to `dist/`
- `npm run preview` — Preview the production build locally
- `npx oxlint` — Run linter checks

## Project Structure

```text
src/
  data/
    events.json           # 4 fictional matches (2 Football, 2 Cricket)
    stadium.json          # Northlight Park bowl geometry & 28 section definitions
    tickets.json          # Ticket categories, fees & spotlight seats
  types/
    stadium.ts            # TypeScript domain interfaces
  utils/
    stadiumMath.ts        # Shared superellipse parametric curve, normals & arc-length sampling
    seatGenerator.ts      # Deterministic 10,268-seat catalog, NORTHLIGHT bitmap & event pricing
    textures.ts           # Procedural canvas textures (pitches, LED ribbon, ad boards, facade, plaza)
  store/
    useBookingStore.ts    # Zustand store for events, views, seats, basket & mock checkout
  scene/
    StadiumCanvas.tsx     # R3F Canvas, postprocessing (Bloom, Vignette, ACES) & ErrorBoundary
    CameraController.tsx  # GSAP flights, overview drift & in-place seat drag-to-look
    Lighting.tsx          # Night sky shader dome, starfield, floodlights & magenta plaza light
    Pitch.tsx             # Dynamic Football Pitch / Oval Cricket Ground
    StadiumBowl.tsx       # Stepped risers, VIP glass ring, vomitories, facade shell & hover overlay
    StadiumSeats.tsx      # Single-draw-call InstancedMesh seating (10,268 chairs) & raycasting
    LedRibbon.tsx         # Scrolling 360° dynamic LED fascia ribbon
    StadiumRoof.tsx       # Cantilevered roof, skylight ring, trusses, floodlights & corner masts
    Surroundings.tsx      # Pink entrance plaza, ring road, instanced cars, lamps & trees
  components/
    TopBar.tsx            # Brand wordmark, sport toggle & active match card
    BottomBar.tsx         # Fullscreen toggle, back/all-sections controls, breadcrumb & basket trigger
    QuickSectionPicker.tsx# Collapsible tier/section browser for mobile & desktop convenience
    SectionTooltip.tsx    # Floating hover info panel in overview
    SectionLegend.tsx     # Seat color status legend in section view
    SeatDetailCard.tsx    # Spectator seat info, adjacent seat stepper & amber Add to Basket CTA
    EventSelectorModal.tsx# Football & Cricket match selector overlay
    BasketDrawer.tsx      # Basket breakdown, removal & mock checkout form
    BookingConfirmation.tsx # Digital match pass confirmation with SVG pass code
    Toast.tsx             # Action feedback notifications
    LoadingOverlay.tsx    # Smooth initial scene reveal
```
