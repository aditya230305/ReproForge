# ReproForge interface direction

## Product design goal

Help an engineer move from an incoming bug report to a reproducible, evidence-backed investigation with as little ambiguity and UI overhead as possible. The interface should feel dependable and calm under pressure.

## Visual system

- Use a cool, near-white workspace canvas with white content surfaces and thin neutral dividers.
- Use ink-dark navigation as a stable frame. Keep active navigation visible without bright glow or oversized decoration.
- Reserve blue for primary actions, active states, and links. Use amber, red, and green only to communicate severity or status.
- Keep text hierarchy compact and legible: clear page title, plain-language helper copy, predictable labels, tabular data aligned for scanning.
- Prefer crisp edges, modest corner radii, restrained shadows, and generous spacing between sections. Avoid gradients, glass effects, ornamental stats, and decorative AI motifs.
- Provide a dark theme using the same role-based color tokens and contrast relationships; do not simply invert the light palette.
- Put the light/dark control in the global header, give it a clear accessible name, honor the operating-system preference on first visit, and remember the user's explicit choice.
- Tune light and dark palettes independently. Check text, muted labels, borders, focus rings, status chips, and primary controls in both modes against WCAG AA contrast targets; color must not be the only status cue.

## Usability rules

- Keep the main task visible: finding, creating, and updating an investigation.
- Use user language for labels and explain unfamiliar technical terms in context.
- Make search, status, severity, and sorting behavior easy to discover and reset.
- Preserve filters and return context when opening an investigation and navigating back to the list.
- Every data view needs clear loading, empty, error, retry, and success states. Errors should say what failed and offer a useful next action.
- Use confirmation for destructive actions and show the consequence in plain language.
- Make primary actions visually distinct, while keeping secondary actions quiet and consistent.
- Support keyboard navigation, visible focus, semantic controls, sufficient contrast, and responsive layouts without hidden critical actions.
- Treat live service health and example/demo data distinctly; never present fabricated data as a user's operational state.

## Motion

- Motion is functional feedback, not decoration. Use short 120–180 ms transitions for color, border, and hover feedback.
- Use restrained entrance and state-change motion only when it clarifies hierarchy or confirms an action: e.g. a subtle page transition, sidebar collapse, loading placeholder, saved-state confirmation, or opening a detail panel.
- Avoid motion on every card or statistic. Keep important content stable so the interface remains quick to scan.
- Use small movement only to confirm a deliberate interaction; avoid parallax, looping motion, springy cards, or animated dashboard numbers.
- Respect `prefers-reduced-motion` and keep all transitions nonessential to understanding state.
- Loading indicators should communicate progress without shifting surrounding layout.

## Rebuild sequence

1. Approve the information architecture and core flows before wiring data.
2. Build sign-up, sign-in, investigation list, create/edit/detail, and evidence flows as the first usable release.
3. Validate empty, error, slow-network, mobile, keyboard, and dark-theme states.
4. Add optional analysis and knowledge features only after core workflows are reliable.
5. Keep the existing hosted URL on its current deployment until the replacement is reviewed and ready to switch.
