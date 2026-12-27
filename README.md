![Calcora – Smart Calculator Studio](./Calcora%20banner.png)

# Calcora – Smart Calculator Studio

**Calculate. Convert. Visualize.**

Calcora is a responsive calculator app with four modes: Standard, Scientific, Unit Converter, and Graph Plotter. It is built with HTML, CSS, and browser JavaScript modules, with no build step or third-party JavaScript dependencies.

## Features

### Standard Calculator

- Add, subtract, multiply, and divide with decimal input and chained basic operations.
- Use AC, DEL, and equals controls.
- Use keyboard digits, `.`, `+`, `-`, `*`, `/`, Enter or `=`, Backspace, and Escape.
- Division by zero displays an error and is not added to History.

### Scientific Calculator

- Evaluate expressions with parentheses, precedence, unary signs, powers, and factorials.
- Use square root, sine, cosine, tangent, base-10 logarithm, and natural logarithm.
- Use π and e; choose degrees or radians for trigonometric functions.
- Expressions are parsed by Calcora's defined math grammar rather than executed as JavaScript.

### Unit Converter

Convert finite decimal or scientific-notation values in eight categories: length, weight/mass, temperature, area, volume, speed, time, and data storage. Swap units, clear the input, and copy a valid result when browser clipboard access is available. Data storage conversions use decimal (base 10) units.

### Graph Plotter

- Plot up to five functions of `x`; six presets include `x^2`, `sin(x)`, `cos(x)`, `1/x`, `sqrt(x)`, and `abs(x)`.
- Add, hide, and remove functions; select degrees or radians.
- Zoom, reset the view, and pan with pointer dragging or the keyboard.
- Hover or drag to inspect coordinates. Focus the canvas and use Arrow keys to pan; hold Shift with an arrow key to move the coordinate crosshair. Screen readers receive keyboard instructions and settled coordinate updates.
- The graph starts with `x^2`. Functions and viewport are currently kept in memory and reset on reload.

### Memory, History, and Themes

- Memory supports MC, MR, M+, M−, and MS in Standard and Scientific modes.
- History stores up to 50 successful Standard and Scientific calculations, newest first. Entries can be copied, removed, or cleared. Consecutive duplicates are skipped.
- Switch between dark and light themes.
- Theme, mode, memory, and History use browser `localStorage`. If a write fails, Calcora keeps the current session usable and shows a brief save warning.

### Keyboard and Accessibility

- The four-mode radio group supports arrow-key navigation, Home, End, and Enter activation; the selected mode and focus stay synchronized.
- The graph canvas has screen-reader instructions associated with it and announces inspected coordinates after keyboard movement settles.
- Calculator shortcuts ignore editable fields so they do not take over text entry in the converter or graph input.

## Technology

- HTML and CSS, including CSS variables for the themes and responsive layout
- Plain JavaScript ES modules and the Canvas 2D API
- Node.js built-in test runner (`node:test`); no test dependencies are required
- Inter and JetBrains Mono are requested from Google Fonts, with system font fallbacks

## Architecture

`index.html` loads the styles in `css/` and starts `js/app.js`. The app module connects the controls to the modules under `js/core/` (calculation and data rules) and `js/ui/` (events and rendering).

```text
.
├── .gitignore
├── AGENTS.md
├── assets/calcx-logo.svg
├── css/
│   ├── base.css
│   ├── components.css
│   └── themes.css
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DEVELOPMENT.md
│   └── FEATURES.md
├── js/
│   ├── app.js
│   ├── core/
│   │   ├── calculator.js
│   │   ├── converter.js
│   │   ├── expression.js
│   │   ├── graph.js
│   │   ├── memory.js
│   │   ├── scientific.js
│   │   └── storage.js
│   └── ui/
│       ├── converterUI.js
│       ├── display.js
│       ├── graphRenderer.js
│       ├── graphUI.js
│       ├── history.js
│       ├── keyboard.js
│       ├── memoryBar.js
│       ├── modeSwitcher.js
│       ├── storageFeedback.js
│       └── theme.js
├── tests/calcx.test.mjs
├── index.html
├── script.js              # Legacy standalone file; not loaded by index.html
├── style.css               # Legacy standalone file; not loaded by index.html
└── README.md
```

## Preview

![Calcora Standard Calculator in dark theme](./Smart-Calculator%3Ascreenshots%3A/standard-calculator.png)

*Standard Calculator: dark theme, keypad, Memory controls, and History panel.*

![Calcora Scientific Calculator](./Smart-Calculator%3Ascreenshots%3A/scientific-calculator.png)

*Scientific Calculator: scientific keypad, angle mode, and calculation History.*

![Calcora Unit Converter](./Smart-Calculator%3Ascreenshots%3A/unit-converter.png)

*Unit Converter: category, source and destination units, and live result.*

![Calcora Graph Plotter](./Smart-Calculator%3Ascreenshots%3A/graph-plotter.png)

*Graph Plotter: function controls and plotted curves.*

## Setup and Running

Requirements: a modern browser and Python 3 for the suggested local server. No package installation or build step is needed.

From the project root, run:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000). Stop the server with Ctrl+C. Serving over HTTP is recommended for JavaScript modules.

## Tests

With Node.js available, run the complete existing suite from the project root:

```bash
node --test tests/calcx.test.mjs
```

The suite checks calculator and expression behavior, conversion examples, graph state and keyboard handling, memory and storage failures, mocked mode/theme/history interactions, and static safety/style integrity. It does not launch a real browser or verify visual rendering, real assistive technology behavior, or every device/browser combination.

## Known Limitations

- Standard mode handles chained basic arithmetic; parentheses and scientific functions are in Scientific mode.
- The expression engine handles its documented math grammar; it is not symbolic algebra software.
- Graph functions and viewport are not saved between page loads, and no more than five curves can be shown at once.
- History contains only successful Standard and Scientific calculations, not conversions or graph expressions.
- Preferences and saved values depend on browser `localStorage`; browser settings can clear that data. Clipboard actions depend on browser support and permissions.
- The automated suite is not a real browser or cross-device test suite.

## Possible Future Improvements

- Add real-browser checks for keyboard flows, accessibility announcements, and responsive layouts.
- Add optional persistence for graph functions and viewport settings.
- Add more converter categories with focused conversion tests.
- Capture and maintain the five portfolio screenshots listed above.

## More Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Features](docs/FEATURES.md)
- [Development](docs/DEVELOPMENT.md)
