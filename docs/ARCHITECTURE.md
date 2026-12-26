# Calcora Architecture

This guide explains how the current Calcora page is assembled and where its behavior lives. It describes the implementation in the repository; it is not a proposed redesign.

## Runtime Overview

The browser opens `index.html`. That page loads the theme, base, and component stylesheets and starts `js/app.js` as an ES module. The app entry point creates the feature modules, connects them to elements in the page, and switches between Standard, Scientific, Converter, and Graph modes.

```text
index.html
  ├── css/themes.css, css/base.css, css/components.css
  └── js/app.js
        ├── js/core/*  (calculation and data rules)
        └── js/ui/*    (DOM events and rendering)
```

There is no bundler or framework in the current project. `index.html` does not load the root `script.js` or `style.css`; those are earlier standalone files retained in the repository.

## Main Parts

### Page and styles

- `index.html` contains the calculator controls, converter panel, graph panel, history area, and theme/mode controls.
- `css/themes.css` defines color variables for dark and light themes.
- `css/base.css` provides shared page and layout rules.
- `css/components.css` styles the feature-specific controls and panels.
- `assets/calcx-logo.svg` is the Calcora application logo.

### Application wiring

`js/app.js` is the composition point. It initializes the theme, creates standard and scientific calculator state, memory, history, converter UI, graph UI, display and keyboard handling, then connects mode and button events. It selects which panel is visible and saves the selected calculator mode.

### Core logic

Core modules contain the calculation rules separately from page rendering:

- `js/core/calculator.js` manages standard calculator state and basic arithmetic.
- `js/core/scientific.js` builds scientific expressions and calls the expression engine.
- `js/core/expression.js` tokenizes expressions, converts tokens to Reverse Polish Notation, and evaluates them with explicit operators and functions. It does not execute user input as JavaScript.
- `js/core/converter.js` defines supported units and conversion formulas.
- `js/core/graph.js` validates and compiles expressions of `x`, manages graph state, samples points, and splits curves at gaps or detected jumps.
- `js/core/memory.js` manages calculator memory.
- `js/core/storage.js` wraps browser storage operations and JSON parsing in safe fallbacks.

### UI modules

Modules in `js/ui/` connect user actions with core logic and render results. `display.js` updates the calculator display; `keyboard.js` maps supported keys; `history.js` renders and persists successful calculations; `memoryBar.js` handles memory controls; `theme.js` applies and saves the theme; `converterUI.js` manages converter controls; and `graphUI.js` plus `graphRenderer.js` manage graph interactions and canvas drawing.

## Data Flow

For calculator input, the page event is handled by `app.js`, which calls the active calculator state object. The calculator returns a snapshot for the display. When calculation succeeds, its callback adds the expression and result to History. Scientific calculations use the shared expression engine. Invalid expressions or mathematical domains produce errors for the UI to display.

The converter UI reads category, units, and numeric text, then calls the pure conversion function. It displays the result or validation feedback. It does not add conversions to calculation History.

The graph UI sends an entered expression to the graph store. The store compiles it using the expression engine with `x` enabled. The renderer samples each enabled expression over the current viewport and draws the curves on a canvas.

## Browser-Persisted Values

The app uses `localStorage` for:

- Theme preference (`calcx_theme`)
- Active mode (`calcx_mode_v1`)
- Calculator memory (`calcx_memory_v1`)
- Calculation History (`calcx_history_v1`)

The storage wrapper catches browser storage failures and returns fallback values. When a user initiated write or removal fails, the related UI reports that the change may not survive a reload; repeated warnings are rate-limited. In-memory calculator, memory, and history state remain usable for the current session. Graph expressions and the graph viewport are held in memory and are recreated when the app initializes.

## Tests

`tests/calcx.test.mjs` imports core modules and selected UI modules directly. It covers arithmetic, safe expression parsing, scientific angle modes, converter examples, graph state and keyboard handling, memory/storage failures, mocked mode/theme/history interactions, and static checks for prohibited dynamic evaluation and CSS custom property consistency. It does not start a browser or test live rendering or assistive technology behavior.
