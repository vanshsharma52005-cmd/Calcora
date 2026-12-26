# Calcora Development Guide

This guide is for people learning the project or making small, reviewable improvements. Calcora currently uses plain HTML, CSS, and JavaScript ES modules, so there is no dependency installation or compile step.

## Requirements

- A modern browser with JavaScript modules and canvas support
- Python 3 for the suggested local static server
- Node.js for the automated test suite

The app requests Inter and JetBrains Mono from Google Fonts, but CSS includes fallback fonts if those requests are unavailable.

## Run the App Locally

From the project root, start a static server:

```bash
python3 -m http.server 8000
```

Then visit [http://localhost:8000](http://localhost:8000). Stop the server with Ctrl+C. `index.html` loads `js/app.js` as a module and loads `css/themes.css`, `css/base.css`, and `css/components.css`.

## Run Tests

From the project root, run:

```bash
node --test tests/calcx.test.mjs
```

The tests use Node's built-in `node:test` and `node:assert/strict` modules. They exercise core logic, selected UI modules with small mocks, storage failures, and static safety/style integrity. They do not run a real browser and do not provide visual, assistive technology, or cross-device coverage.

## Where to Make Changes

- Change page structure or accessible labels in `index.html`.
- Change theme variables in `css/themes.css`; shared layout rules are in `css/base.css`; feature-specific styling is in `css/components.css`.
- Change app initialization, mode switching, or module connections in `js/app.js`.
- Change math and data rules in the appropriate `js/core/` module.
- Change DOM events and rendering in the matching `js/ui/` module.
- Add or adjust core behavior tests in `tests/calcx.test.mjs`.

The root `script.js` and `style.css` are older standalone files. The active page references the modular `js/app.js` entry point and styles under `css/`.

## Safe Change Workflow

1. Read the current root `AGENTS.md` and inspect the code related to the task.
2. Follow the existing module boundaries. Keep the change focused on the requested behavior.
3. For expression features, use the tokenizer/evaluator in `js/core/expression.js`. Do not use `eval()` or `new Function()`.
4. Preserve the current app features and existing localStorage values. Avoid changing storage keys or data formats without a clear compatibility plan.
5. Add or update a focused test for behavior changes.
6. Run the relevant tests and report the command and actual result. For UI-only work, also describe any manual browser checks that were performed.
7. Explain important changes in beginner-friendly terms.

Large changes should be divided into smaller phases and planned with the user before implementation. Do not install packages unless the requested work needs them. Do not publish, deploy, or push changes without explicit permission.

## Current Test Scope and Known Gaps

The existing Node suite checks standard/scientific calculations, supported expression behavior and errors, converter examples, graph state/sampling, memory/storage helpers, unsafe evaluation patterns, and CSS custom properties. The repository has no package manifest or browser automation setup. The suite does not verify real browser rendering, clipboard permissions, mobile behavior, keyboard navigation across every mode, or compatibility with every browser.
