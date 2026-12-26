# Calcora – Smart Calculator Studio

Project guidance for AI coding assistants and contributors. Read this file before starting each new task.

## Working style

- Inspect the relevant existing code and project guidance before changing anything.
- Keep working features intact. Extend or repair the current implementation instead of rebuilding it.
- Make small, targeted changes and avoid editing unrelated files.
- Explain important changes in beginner-friendly language, including what they do and why.
- For a large change, first describe the plan and wait for the user's approval. Break approved large work into small phases and complete each carefully.
- Do not install dependencies unless they are necessary for the requested work.
- Once relevant files are known, avoid repeatedly scanning the whole project.

## Protected data and actions

- Never modify, delete, or overwrite `backups/v1-smart-calculator/`.
- Never read or modify files inside any `venv/` folder.
- Preserve existing browser `localStorage` data and Git history. Do not clear or rewrite user data as part of unrelated work.
- Never push to GitHub, deploy, or publish without the user's explicit permission.
- Do not delete files or make broad destructive changes unless the user explicitly asks for them.

## Existing product requirements

Preserve all existing calculator capabilities when making changes:

- Standard Calculator
- Scientific Calculator
- Unit Converter
- Graph Plotter
- Memory
- History
- Dark and Light themes

Never use `eval()` or `new Function()` to evaluate expressions. Use and extend the project's safe expression engine instead.

## Project structure

- `index.html`: application page and controls
- `js/app.js`: application wiring
- `js/core/`: calculator, expression, conversion, graph, memory, and storage logic
- `js/ui/`: display, history, keyboard, converter, graph, memory, and theme interfaces
- `css/` and `style.css`: application styles
- `tests/calcx.test.mjs`: automated Node.js tests
- `backups/v1-smart-calculator/`: protected backup; do not touch

Prefer placing a change in the existing module responsible for that behavior. Check nearby code and tests before adding or changing APIs.

## Verification

- Run relevant existing tests after code changes. The current test suite can be run with `node --test tests/calcx.test.mjs` when Node.js is available.
- Add or update focused tests for behavior changes when appropriate.
- Do not claim that tests passed unless they were actually run; report any skipped or failing checks plainly.
- For documentation-only changes, code tests may not apply; say so rather than implying they were run.

## Learning and portfolio quality

Favor clear, maintainable code and explain non-obvious choices in plain language. Keep the app stable and accessible, and preserve its existing behavior while improving it.
