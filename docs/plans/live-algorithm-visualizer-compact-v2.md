# Visualizer compact V2

Approved scope: the user's direct follow-up requests a smaller supplementary visualization with code as the primary content. This refines approved V1 UI scope; no further permission is needed for this reversible layout change.

Observed: V1 reserves 40% height, repeats status/toolbars and immediately shows tabs, call frames, range controls and capability help. Mobile enforces 300px for the panel. These compete with editing.

Plan: default to 28% (20–75% resize), use a new compact-height preference so the old 40% default does not defeat the change, combine run/Live/details/window controls in one toolbar, use accessible icon playback controls, show only recorded arrays/current-step explanation by default, and reveal case selection/tabs/inspectors/capabilities through Details. Generic variable view remains available for non-array traces. Keep errors, outdated/partial labels, original-line synchronization and all runtime safety unchanged. Mobile minimum panel becomes 210px with one compact playback row.

Paths: visualizer dock/panel/renderers/CSS, visualizer browser tests, feature guide and task evidence. No parser/interpreter/backend/dependency changes.

Additional direct approval: “Tự động phát không cần nhấn gì cả”. Set Live on by default, debounce the initial/open/edit trace for 800 ms, and autoplay accepted successful traces once. Preserve pause/seek, manual mode when Live is off, cancellation on close/collapse and unsupported/error states. Include useVisualizer.ts lifecycle changes and automatic browser regression cases. No remote costs or consent changes. Risk: low for execution, medium for clipping/accessibility. Preserve other work. Intelligence gate DEGRADED (stale indexes); bounded source verification used and optional refresh attempted.

Validate: typecheck, formatting, existing real-worker browser regressions plus explicit desktop/mobile checks that code is taller than the default panel, advanced content starts closed, and detail toggling preserves execution. Review rendered screenshots, product wording/accessibility and final scoped diff. No deployment.
