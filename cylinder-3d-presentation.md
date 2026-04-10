# 3D Cylinder Geometry Presentation

## Goal
Build an interactive 3D web presentation demonstrating cylinder geometry properties: creation via rotation, cross-sections (vertical/horizontal/angled), and surface unfolding — for a college math class.

## Project Type
**WEB** → `frontend-specialist` + `game-developer`

## Success Criteria
- [ ] Rectangle rotates around axis → forms cylinder (LatheGeometry animation)
- [ ] 3 cross-section planes toggle on/off (vertical=rectangle, horizontal=circle, angled=ellipse)
- [ ] Cylinder unfolds into flat development (2 circles + 1 rectangle)
- [ ] Scene rotatable via mouse (OrbitControls)
- [ ] Runs in browser, works on projector

---

## Tech Stack

| Technology | Version | Why |
|---|---|---|
| **Three.js** | ^0.170 | Industry standard for 3D web viz. `LatheGeometry` for rotation, `clippingPlanes` for sections, `BufferGeometry` for unfolding. Per `web-games` skill: "Three.js → Visualizations, lightweight" |
| **GSAP** | ^3.12 | Timeline-based animation with `.progress()` scrubbing. Per `motion-graphics` skill: "Complex sequenced animations → GSAP" |
| **Vite** | ^6.x | Zero-config dev server, instant HMR, ES modules |
| **lil-gui** | ^0.19 | Lightweight debug/params GUI for toggling sections |

**Why NOT GeoGebra:** Teacher mentioned it, but it's limited in custom animation control. We can achieve a far more polished, interactive result with Three.js while covering all requirements.

**Why NOT Babylon.js:** Per `web-games` skill — Babylon is "Full engine, XR". Overkill for educational geometry visualization.

---

## File Structure

```
3d-math-geo/
├── index.html                # Entry point, UI overlay
├── package.json              # Dependencies
├── vite.config.js            # Minimal config
├── src/
│   ├── main.js               # Scene, camera, renderer, loop, controls
│   ├── style.css             # UI styling, dark theme, controls panel
│   ├── cylinder/
│   │   ├── creation.js       # Epic 1: LatheGeometry rotation animation
│   │   ├── sections.js       # Epic 2: Clipping planes (3 types)
│   │   └── unfolding.js      # Epic 3: Surface development animation
│   ├── ui/
│   │   ├── controls.js       # Play/pause, slider, mode switcher
│   │   └── labels.js         # CSS2DRenderer dimension labels (r, h, 2πr)
│   └── scene/
│       ├── lighting.js       # 3-point studio lighting
│       └── helpers.js        # Grid, axes, coordinate system
```

---

## Task Breakdown

### Phase 1: Foundation
**Agent:** `game-developer` | **Skills:** `web-games`, `3d-games`, `clean-code`

- [ ] **T1: Project setup** → Run `npm create vite@latest ./ -- --template vanilla`, install `three`, `gsap`, `lil-gui` → Verify: `npm run dev` shows blank page
- [ ] **T2: Scene boilerplate** → Create `main.js` with Scene, PerspectiveCamera(50, ...), WebGLRenderer(antialias), OrbitControls(damping), resize handler, animation loop → Verify: rotating cube visible at localhost
- [ ] **T3: Lighting & environment** → 3-point lighting: DirectionalLight (key), HemisphereLight (fill), PointLight (rim). Dark background gradient. Grid + AxesHelper. Per `3d-games` skill: "Directional=Sun, Point=Lamps, Ambient=Base" → Verify: cube has proper shading and shadows

### Phase 2: Epic 1 — Cylinder Creation (Rotation Animation)
**Agent:** `game-developer` | **Skills:** `3d-games`, `web-games`

- [ ] **T4: LatheGeometry rotation** → Create `creation.js`. Define rectangle profile as Vector2 points. Use `LatheGeometry(points, 64, 0, phiLength)` where `phiLength` animates 0→2π. Show the source rectangle as wireframe in scene. Dispose old geometry on update. Per `3d-games` skill rendering pipeline: vertex processing → rasterization. → Verify: slider controls phiLength, rectangle "sweeps" into cylinder
- [ ] **T5: Visual source rectangle** → Show a flat PlaneGeometry representing the 2D rectangle before rotation begins. Highlight the rotation axis (Y-axis) with a dashed line. Fade/hide rectangle as cylinder forms → Verify: rectangle visible at t=0, axis visible, cylinder forms as phiLength grows

### Phase 3: Epic 2 — Cross-Sections
**Agent:** `game-developer` + `frontend-specialist` | **Skills:** `3d-games`, `frontend-design`

- [ ] **T6: Vertical section (axial)** → Create `sections.js`. Use `THREE.Plane` passing through Y-axis. Enable `renderer.localClippingEnabled = true`. Apply clipping plane to cylinder material. Use stencil buffer to show filled cross-section (rectangle shape). Add colored plane helper → Verify: toggle shows vertical cut revealing rectangle
- [ ] **T7: Horizontal section** → Second `THREE.Plane` perpendicular to Y-axis. Position at adjustable height. Cross-section = circle. Use stencil capping → Verify: toggle shows horizontal cut revealing circle
- [ ] **T8: Angled section** → Third `THREE.Plane` at ~45° angle. Cross-section = ellipse. Rotatable normal vector → Verify: toggle shows angled cut revealing ellipse
- [ ] **T9: Section toggle UI** → `lil-gui` folder with checkboxes for each section plane + position/angle sliders → Verify: each section independently toggleable

### Phase 4: Epic 3 — Unfolding (Развёртка)
**Agent:** `game-developer` + `frontend-specialist` | **Skills:** `3d-games`, `motion-graphics`

- [ ] **T10: Separate mesh parts** → Build cylinder from 3 meshes in a Group: lateral surface (`CylinderGeometry openEnded:true`), top cap (`CircleGeometry`), bottom cap (`CircleGeometry`). Assign distinct colors per part (lateral=teal, top=coral, bottom=gold). Per `frontend-design` skill: no purple ban ✅ → Verify: assembled cylinder looks identical to solid one
- [ ] **T11: Lateral surface morph** → Custom `BufferGeometry` for lateral. Store cylinder vertex positions and flat rectangle positions. Interpolate via lerp: `pos.x = lerp(r·cos(θ), r·θ, t)`, `pos.z = lerp(r·sin(θ), 0, t)`. Update `needsUpdate=true`. Per `3d-games` skill: "Vertex Processing → Transform geometry" → Verify: lateral morphs from cylinder surface to flat rectangle
- [ ] **T12: Cap animation** → GSAP timeline: caps detach, translate outward, rotate from vertical to horizontal, land flat beside rectangle → Verify: caps fly to correct position beside unfolded lateral
- [ ] **T13: Dimension labels** → CSS2DRenderer labels: `r` (radius), `h` (height), `2πr` (width of unfolded rectangle), `S_бок = 2πrh`, `S_осн = πr²`. Labels fade in when parts reach flat state → Verify: labels appear positioned correctly on flat development
- [ ] **T14: GSAP timeline + scrubber** → Master timeline coordinating T11+T12, `paused:true`. HTML range input synced to `timeline.progress()`. Play/Pause/Reverse buttons. Per `motion-graphics` skill: "Timeline for orchestration, stagger 0.05-0.15s" → Verify: slider scrubs animation, buttons work

### Phase 5: Epic 4 — Interaction & Polish
**Agent:** `frontend-specialist` | **Skills:** `frontend-design`, `animation-guide`

- [ ] **T15: Mode switcher** → UI to switch between 3 modes: "Creation" (Epic 1), "Sections" (Epic 2), "Unfolding" (Epic 3). Only show relevant geometry + controls per mode. Smooth camera transition between modes → Verify: toggling modes shows correct view with smooth animation
- [ ] **T16: UI styling** → Dark theme control panel. High-contrast colors for projector. Google Font (Inter). Styled buttons with hover states. Per `frontend-design` skill: "No glassmorphism as default, no purple, bold contrast" → Verify: UI readable on projector, no purple colors
- [ ] **T17: Keyboard shortcuts** → Space=play/pause, 1/2/3=switch modes, R=reverse → Verify: keyboard works

### Phase X: Verification
- [ ] **V1:** `npm run build` succeeds
- [ ] **V2:** `npm run dev` → all 3 modes work
- [ ] **V3:** Cross-sections toggle correctly
- [ ] **V4:** Unfolding animation scrubs smoothly
- [ ] **V5:** OrbitControls work (360° rotation)
- [ ] **V6:** No purple/violet colors used
- [ ] **V7:** Labels display correct formulas

---

## Technical Deep-Dive: Key Algorithms

### LatheGeometry Rotation (Epic 1)
```
// Rectangle → Cylinder via revolution
points = [Vector2(radius, -height/2), Vector2(radius, height/2)]
LatheGeometry(points, segments=64, phiStart=0, phiLength=animatedAngle)
// phiLength: 0 → 2π over animation duration
// Must dispose() old geometry each update
```

### Clipping Planes (Epic 2)
```
// Vertical: normal=(1,0,0), constant=0 → cuts through Y-axis
// Horizontal: normal=(0,-1,0), constant=adjustable → parallel to base
// Angled: normal=rotated vector, constant=0 → oblique cut
// renderer.localClippingEnabled = true
// material.clippingPlanes = [activePlane]
// Stencil buffer for solid cross-section cap
```

### Vertex Interpolation (Epic 3)
```
// For each vertex at angle θ, height y:
// Cylinder state: (r·cos(θ), y, r·sin(θ))
// Flat state:     (r·θ, y, 0)
// Interpolated:   lerp(cylinder, flat, progress)
```

---

## Risks & Mitigations

| Risk | Mitigation |
|---|---|
| LatheGeometry re-creation is expensive | Only update on slider input, not every frame. Use ~64 segments max |
| Stencil buffer for section caps is complex | Fallback: use simple colored plane at clipping position instead of true stencil capping |
| Deadline is tomorrow | Focus on Epics 1, 3, 4 first (most visual impact). Epic 2 (sections) can use simplified approach |
| Projector colors wash out | Use high-saturation, high-contrast palette. Test with increased brightness |

---

## Notes
- Language: UI labels in Russian (формулы: S_бок, S_осн, жазбасы). Variable names in English.
- The pyramid (Epic 5) is explicitly deferred — cylinder only per user request.
- Per `3d-games` skill: "60fps budget = 16.67ms". Our scene is simple enough — no optimization concerns.
- Per `clean-code` skill: SRP — one module per epic. Max 20 lines per function.
