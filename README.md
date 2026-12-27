![Calcora – Smart Calculator Studio](./Calcora%20banner.png)

# Calcora – Smart Calculator Studio

**Calculate. Convert. Visualize.**

**[Live Demo](https://vanshsharma52005-cmd.github.io/Calcora/)**

## About Calcora

Calcora is a browser-based calculator application for everyday arithmetic, scientific calculations, unit conversions, and exploring functions on a graph. Its four modes are Standard Calculator, Scientific Calculator, Unit Converter, and Graph Plotter. The app runs as a static site and does not require a build step or JavaScript dependency installation.

## Preview

![Calcora Standard Calculator in dark theme](./Smart-Calculator%3Ascreenshots%3A/standard-calculator.png)

*Standard Calculator: dark theme, keypad, Memory controls, and History panel.*

![Calcora Scientific Calculator](./Smart-Calculator%3Ascreenshots%3A/scientific-calculator.png)

*Scientific Calculator: scientific keypad, angle mode, and calculation History.*

![Calcora Unit Converter](./Smart-Calculator%3Ascreenshots%3A/unit-converter.png)

*Unit Converter: category, source and destination units, and live result.*

![Calcora Graph Plotter](./Smart-Calculator%3Ascreenshots%3A/graph-plotter.png)

*Graph Plotter: function controls and plotted curves.*

## Key Features

- **Standard Calculator:** chained addition, subtraction, multiplication, and division with decimal input, plus clear, delete, and keyboard controls.
- **Scientific Calculator:** parentheses, powers, factorials, square roots, trigonometric functions, logarithms, π and e constants, and degree/radian selection.
- **Unit Converter:** eight categories—length, weight/mass, temperature, area, volume, speed, time, and data storage—with unit swapping, clear, live results, and copy when clipboard access is available.
- **Graph Plotter:** plot, show, hide, and remove up to five functions. Pan by dragging or using arrow keys, zoom or reset the view, and inspect coordinates with the pointer or Shift+Arrow keys.
- **Memory and History:** MC, MR, M+, M−, and MS memory operations persist in browser `localStorage`. History also persists, keeps up to 50 successful Standard and Scientific calculations, and supports copy, remove, and clear.
- **Themes:** dark and light themes are available; the selected theme and calculator mode are saved in `localStorage`.
- **Safe expressions:** expressions are parsed and evaluated by Calcora’s own math engine. User input is not executed with `eval()` or `new Function()`.
- **Keyboard access:** calculator shortcuts and mode navigation are available from the keyboard. The graph canvas supports keyboard panning and coordinate inspection, with instructions and coordinate announcements for assistive technology.

## Technology Stack

- HTML5
- CSS3
- Vanilla JavaScript with ES modules
- Canvas 2D API for graph rendering
- Node.js built-in test runner (`node:test`)
- Google Fonts (Inter and JetBrains Mono), with system font fallbacks

There is no framework, build system, or third-party JavaScript dependency in the active application.

## Getting Started

Open the project folder in a terminal. It is the folder that contains `index.html`. Python 3 is required for the local HTTP server:

```bash
python3 -m http.server 8001
```

Open [http://localhost:8001](http://localhost:8001) in a browser. Stop the server with `Ctrl+C`. Serving the files over HTTP lets the browser load the JavaScript ES modules reliably. Node.js is needed only to run the automated tests.

## Project Structure

```text
.
├── .gitignore
├── AGENTS.md
├── Calcora banner.png
├── README.md
├── assets/
│   └── calcx-logo.svg
├── css/
│   ├── base.css
│   ├── components.css
│   └── themes.css
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DEVELOPMENT.md
│   └── FEATURES.md
├── index.html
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
├── Smart-Calculator:screenshots:/
│   ├── graph-plotter.png
│   ├── scientific-calculator.png
│   ├── standard-calculator.png
│   └── unit-converter.png
├── tests/
│   └── calcx.test.mjs
├── script.js  # Legacy standalone file; not loaded by index.html
└── style.css  # Legacy standalone file; not loaded by index.html
```

## Running Tests

From the project folder, run the existing Node.js test suite:

```bash
node --test tests/calcx.test.mjs
```

The suite has 16 tests. It covers calculator and expression behavior, converter examples, graph data and renderer interactions, memory and storage failures, history, themes, mode switching, and static safety/style checks. These automated tests do not launch a browser or verify visual layout, real assistive technology behavior, or browser compatibility.

## Browser Requirements

Calcora requires a browser that supports JavaScript ES modules, the Canvas 2D API, and `localStorage`. The README does not specify browser versions; no browser-version compatibility matrix is provided. Copy actions depend on the browser’s Clipboard API and its permissions. Google Fonts are requested externally, with local system font fallbacks if the request is unavailable.

## Development and Contributions

See the [Development Guide](docs/DEVELOPMENT.md) for project setup, where to make changes, and the safe development workflow. Keep changes focused, preserve existing features and stored data, and run the relevant tests. Use the existing expression engine for math input; do not add `eval()` or `new Function()`.

## License

No `LICENSE` file is present, so no license has currently been provided.
