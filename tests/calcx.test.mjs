import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { createCalculator } from "../js/core/calculator.js";
import { createScientificCalculator } from "../js/core/scientific.js";
import { compileExpression, evaluateExpression } from "../js/core/expression.js";
import { convertValue, CONVERTER_CATEGORIES } from "../js/core/converter.js";
import { createGraphStore, MAX_GRAPH_FUNCTIONS } from "../js/core/graph.js";
import { createGraphRenderer } from "../js/ui/graphRenderer.js";
import { createMemory, MEMORY_STORAGE_KEY } from "../js/core/memory.js";
import { readJSON, readStorage, writeJSON, writeStorage, removeStorage } from "../js/core/storage.js";
import { bindModeSwitcher } from "../js/ui/modeSwitcher.js";
import { bindKeyboard } from "../js/ui/keyboard.js";
import { createHistory, HISTORY_STORAGE_KEY } from "../js/ui/history.js";
import { initTheme } from "../js/ui/theme.js";
import { createStorageFeedback } from "../js/ui/storageFeedback.js";

function installMemoryStorage() {
  const map = new Map();
  globalThis.localStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
  return map;
}

test("Standard Calculator: basic arithmetic, decimals, DEL, AC, div-by-zero", () => {
  const logged = [];
  const calc = createCalculator({ onCalculate: (e) => logged.push(e) });

  calc.appendNumber("7");
  calc.chooseOperator("+");
  calc.appendNumber("3");
  assert.equal(calc.calculate().currentOperand, "10");

  calc.appendNumber("0");
  calc.appendNumber(".");
  calc.appendNumber("1");
  calc.chooseOperator("+");
  calc.appendNumber(".");
  calc.appendNumber("2");
  assert.equal(calc.calculate().currentOperand, "0.3");

  calc.clear();
  calc.appendNumber("1");
  calc.appendNumber("2");
  calc.appendNumber("3");
  assert.equal(calc.deleteLast().currentOperand, "12");
  assert.equal(calc.clear().currentOperand, "0");

  calc.appendNumber("8");
  calc.chooseOperator("/");
  calc.appendNumber("0");
  const err = calc.calculate();
  assert.equal(err.hasError, true);
  assert.equal(err.currentOperand, "Cannot divide by 0");
  assert.equal(logged.length, 2);
});

test("Standard Calculator: subtraction, multiplication, division, and negative results", () => {
  const calculate = (left, operator, right) => {
    const calc = createCalculator();
    for (const digit of String(left)) calc.appendNumber(digit);
    calc.chooseOperator(operator);
    for (const digit of String(right)) calc.appendNumber(digit);
    return calc.calculate().currentOperand;
  };

  assert.equal(calculate(9, "-", 12), "-3");
  assert.equal(calculate(6, "*", 7), "42");
  assert.equal(calculate(8, "/", 2), "4");
  assert.equal(calculate(0, "-", "12.5"), "-12.5");
});

test("Expression Engine: precedence, parens, trig (DEG/RAD), logs, factorial, safety", () => {
  assert.equal(evaluateExpression("2 + 3 * 4").formatted, "14");
  assert.equal(evaluateExpression("((2 + 3) * (4 - 1))^2").formatted, "225");
  assert.equal(evaluateExpression("2^3^2").formatted, "512");
  assert.equal(evaluateExpression("-2^2 + (-2)^2").formatted, "0");
  assert.equal(evaluateExpression("sqrt(144)").formatted, "12");
  assert.equal(evaluateExpression("sin(30)", { angleMode: "DEG" }).formatted, "0.5");
  assert.equal(evaluateExpression("cos(60)", { angleMode: "DEG" }).formatted, "0.5");
  assert.equal(evaluateExpression("sin(pi / 2)", { angleMode: "RAD" }).formatted, "1");
  assert.equal(evaluateExpression("log(1000)").formatted, "3");
  assert.equal(evaluateExpression("ln(e^2)").formatted, "2");
  assert.equal(evaluateExpression("5!").formatted, "120");
  assert.equal(evaluateExpression("abs(-12.5)").formatted, "12.5");

  // Domain & syntax errors
  assert.equal(evaluateExpression("1 / 0").ok, false);
  assert.equal(evaluateExpression("sqrt(-9)").ok, false);
  assert.equal(evaluateExpression("log(0)").ok, false);
  assert.equal(evaluateExpression("tan(90)", { angleMode: "DEG" }).ok, false);
  assert.equal(evaluateExpression("((1 + 2)").ok, false);
  assert.equal(evaluateExpression("2 + * 3").ok, false);
  assert.equal(evaluateExpression("x + 1").ok, false);

  // Compiled variable expression
  const fn = compileExpression("2*x + 5", { allowVariable: true });
  assert.equal(fn.ok, true);
  assert.equal(fn.evaluate(4).value, 13);
});

test("Scientific Calculator: state, DEG/RAD, and history callback", () => {
  const hist = [];
  const sci = createScientificCalculator({ onCalculate: (e) => hist.push(e) });

  sci.appendScientific("sin(");
  sci.appendNumber("3");
  sci.appendNumber("0");
  sci.appendScientific(")");
  assert.equal(sci.calculate().currentOperand, "0.5");
  assert.equal(hist.length, 1);

  assert.equal(sci.toggleAngleMode().angleMode, "RAD");
  sci.appendScientific("sin(");
  sci.appendScientific("π");
  sci.appendOperator("/");
  sci.appendNumber("2");
  sci.appendScientific(")");
  assert.equal(sci.calculate().currentOperand, "1");
});

test("Scientific Calculator: keypad functions, powers, factorial, constants, parentheses, and domains", () => {
  const scientific = createScientificCalculator();
  const evaluate = (build) => {
    scientific.clear();
    build(scientific);
    return scientific.calculate();
  };
  const closeAfter = (prefix, value) => evaluate((calc) => {
    calc.appendScientific(prefix);
    for (const digit of String(value)) calc.appendNumber(digit);
    calc.appendScientific(")");
  });

  assert.equal(closeAfter("sqrt(", 144).currentOperand, "12");
  assert.equal(closeAfter("tan(", 45).currentOperand, "1");
  assert.equal(closeAfter("log(", 1000).currentOperand, "3");
  assert.equal(evaluate((calc) => {
    calc.appendScientific("ln(");
    calc.appendScientific("e");
    calc.appendOperator("^");
    calc.appendNumber("2");
    calc.appendScientific(")");
  }).currentOperand, "2");
  assert.equal(evaluate((calc) => {
    calc.appendNumber("3");
    calc.appendScientific("^2");
  }).currentOperand, "9");
  assert.equal(evaluate((calc) => {
    calc.appendNumber("5");
    calc.appendScientific("!");
  }).currentOperand, "120");
  assert.equal(evaluate((calc) => {
    calc.appendScientific("(");
    calc.appendNumber("2");
    calc.appendOperator("+");
    calc.appendNumber("3");
    calc.appendScientific(")");
    calc.appendOperator("*");
    calc.appendNumber("4");
  }).currentOperand, "20");

  const piResult = evaluate((calc) => calc.appendScientific("π"));
  assert.ok(Math.abs(Number(piResult.currentOperand) - Math.PI) < 1e-10);
  const eResult = evaluate((calc) => calc.appendScientific("e"));
  assert.ok(Math.abs(Number(eResult.currentOperand) - Math.E) < 1e-10);

  const invalid = evaluate((calc) => {
    calc.appendScientific("sqrt(");
    calc.appendOperator("-");
    calc.appendNumber("1");
    calc.appendScientific(")");
  });
  assert.equal(invalid.hasError, true);
  assert.match(invalid.currentOperand, /negative|domain/i);
});

test("Unit Converter: all 8 categories, benchmarks, negative temps, invalid inputs", () => {
  assert.equal(Object.keys(CONVERTER_CATEGORIES).length, 8);
  assert.equal(convertValue({ categoryKey: "length", fromUnit: "km", toUnit: "m", rawInput: "1" }).formatted, "1000");
  assert.equal(convertValue({ categoryKey: "length", fromUnit: "m", toUnit: "cm", rawInput: "1" }).formatted, "100");
  assert.equal(convertValue({ categoryKey: "weight", fromUnit: "kg", toUnit: "g", rawInput: "1" }).formatted, "1000");
  assert.equal(convertValue({ categoryKey: "temperature", fromUnit: "c", toUnit: "f", rawInput: "0" }).formatted, "32");
  assert.equal(convertValue({ categoryKey: "temperature", fromUnit: "c", toUnit: "k", rawInput: "100" }).formatted, "373.15");
  assert.equal(convertValue({ categoryKey: "area", fromUnit: "m2", toUnit: "ft2", rawInput: "1" }).formatted, "10.76391042");
  assert.equal(convertValue({ categoryKey: "temperature", fromUnit: "c", toUnit: "f", rawInput: "-40" }).formatted, "-40");
  assert.equal(convertValue({ categoryKey: "volume", fromUnit: "l", toUnit: "ml", rawInput: "1" }).formatted, "1000");
  assert.ok(Math.abs(convertValue({ categoryKey: "speed", fromUnit: "kmh", toUnit: "mps", rawInput: "100" }).value - 27.7777777778) < 1e-9);
  assert.equal(convertValue({ categoryKey: "time", fromUnit: "hr", toUnit: "min", rawInput: "1" }).formatted, "60");
  assert.equal(convertValue({ categoryKey: "storage", fromUnit: "b", toUnit: "bit", rawInput: "1" }).formatted, "8");
  assert.equal(convertValue({ categoryKey: "storage", fromUnit: "kb", toUnit: "b", rawInput: "1" }).formatted, "1000");

  assert.equal(convertValue({ categoryKey: "length", fromUnit: "km", toUnit: "m", rawInput: "" }).empty, true);
  assert.equal(convertValue({ categoryKey: "length", fromUnit: "km", toUnit: "m", rawInput: "abc" }).ok, false);
});

test("Graph Store: 8 curves, max 5 limit, toggle, asymptote split, domain, zoom/pan", () => {
  const g = createGraphStore();
  for (const expr of ["x^2", "x^3", "2*x+5", "sin(x)", "cos(x)"]) {
    assert.equal(g.addFunction(expr).ok, true);
  }
  assert.equal(g.addFunction("sqrt(x)").ok, false);
  assert.equal(g.getFunctions().length, MAX_GRAPH_FUNCTIONS);

  g.removeFunction(g.getFunctions()[0].id);
  assert.equal(g.addFunction("1/x").ok, true);
  const inv = g.sampleAll(400).find((c) => c.expression === "1/x");
  assert.ok(inv.segments.length >= 2);

  g.removeFunction(g.getFunctions()[0].id);
  assert.equal(g.addFunction("sqrt(x)").ok, true);
  const sq = g.sampleAll(400).find((c) => c.expression === "sqrt(x)");
  assert.ok(sq.segments.every((seg) => seg.every((p) => p.x >= 0)));

  g.removeFunction(g.getFunctions()[0].id);
  assert.equal(g.addFunction("abs(x)").ok, true);

  const z = g.zoomIn();
  assert.ok(z.xMax < 10);
  assert.ok(g.zoomOut().xMax > z.xMax);
  assert.equal(g.resetViewport().xMax, 10);

  const trigGraph = createGraphStore();
  trigGraph.addFunction("sin(x)");
  trigGraph.setViewport({ xMin: 30, xMax: 31, yMin: -1, yMax: 1 });
  trigGraph.setAngleMode("DEG");
  const degreesY = trigGraph.sampleAll(120)[0].segments[0][0].y;
  trigGraph.setAngleMode("RAD");
  const radiansY = trigGraph.sampleAll(120)[0].segments[0][0].y;
  assert.ok(Math.abs(degreesY - 0.5) < 1e-10);
  assert.ok(Math.abs(radiansY - Math.sin(30)) < 1e-10);
  assert.notEqual(degreesY, radiansY);
});

test("Graph Renderer: keyboard pan, inspection, focus center, and debounced coordinates", async () => {
  const originalWindow = globalThis.window;
  const originalGetComputedStyle = globalThis.getComputedStyle;
  const originalResizeObserver = globalThis.ResizeObserver;
  globalThis.window = { devicePixelRatio: 1, addEventListener() {} };
  globalThis.getComputedStyle = () => ({ getPropertyValue: () => "#000" });
  globalThis.ResizeObserver = undefined;

  try {
    const listeners = new Map();
    const context = {
      setTransform() {}, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
      stroke() {}, arc() {}, fill() {}, fillText() {}, save() {}, setLineDash() {}, restore() {},
    };
    const canvas = {
      width: 0,
      height: 0,
      classList: { add() {}, remove() {} },
      getContext() { return context; },
      getBoundingClientRect() { return { width: 400, height: 200, left: 0, top: 0 }; },
      addEventListener(type, callback) { listeners.set(type, callback); },
    };
    const store = createGraphStore();
    store.addFunction("x^2");
    const coordinates = [];
    const renderer = createGraphRenderer({
      canvas,
      store,
      onCursorMove(position) { coordinates.push(position); },
    });
    renderer.resize();

    listeners.get("focus")();
    assert.deepEqual(coordinates.at(-1), { x: 0, y: 0 });

    const initialViewport = store.getViewport();
    let prevented = false;
    listeners.get("keydown")({
      key: "ArrowRight",
      shiftKey: false,
      preventDefault() { prevented = true; },
    });
    assert.equal(prevented, true);
    assert.ok(store.getViewport().xMin < initialViewport.xMin);

    const rightPannedViewport = store.getViewport();
    listeners.get("keydown")({ key: "ArrowLeft", shiftKey: false, preventDefault() {} });
    assert.ok(store.getViewport().xMin > rightPannedViewport.xMin);

    const beforeUpPan = store.getViewport();
    listeners.get("keydown")({ key: "ArrowUp", shiftKey: false, preventDefault() {} });
    assert.ok(store.getViewport().yMin < beforeUpPan.yMin);
    const beforeDownPan = store.getViewport();
    listeners.get("keydown")({ key: "ArrowDown", shiftKey: false, preventDefault() {} });
    assert.ok(store.getViewport().yMin > beforeDownPan.yMin);

    const pannedViewport = store.getViewport();
    coordinates.length = 0;
    for (const key of ["ArrowRight", "ArrowRight", "ArrowRight", "ArrowLeft", "ArrowUp", "ArrowUp", "ArrowUp", "ArrowDown"]) {
      listeners.get("keydown")({
        key,
        shiftKey: true,
        preventDefault() {},
      });
    }
    assert.deepEqual(store.getViewport(), pannedViewport, "Shift+Arrow moves the inspection point, not the viewport");
    await new Promise((resolve) => setTimeout(resolve, 350));
    assert.equal(coordinates.length, 1, "repeated key presses produce one settled coordinate update");
    assert.ok(coordinates[0].x > pannedViewport.xMin + (pannedViewport.xMax - pannedViewport.xMin) / 2);
    assert.ok(coordinates[0].y > pannedViewport.yMin + (pannedViewport.yMax - pannedViewport.yMin) / 2);

    const beforeViewportControl = coordinates.at(-1);
    store.zoomAt(0.75, 5, 3);
    renderer.render();
    renderer.announceCursorPosition();
    assert.notDeepEqual(
      coordinates.at(-1),
      beforeViewportControl,
      "zoom controls can refresh the announced crosshair coordinates"
    );

    const beforeDrag = store.getViewport();
    listeners.get("pointerdown")({ clientX: 100, clientY: 100, pointerId: 1 });
    listeners.get("pointermove")({ clientX: 120, clientY: 110, pointerId: 1 });
    listeners.get("pointerup")({ pointerId: 1 });
    assert.notDeepEqual(store.getViewport(), beforeDrag, "pointer dragging pans the viewport");

    const previousCoordinateCount = coordinates.length;
    listeners.get("pointermove")({ clientX: 60, clientY: 40, pointerId: 2 });
    assert.equal(coordinates.length, previousCoordinateCount + 1, "pointer movement updates inspected coordinates");

    const beforeZoom = store.getViewport();
    let wheelPrevented = false;
    listeners.get("wheel")({
      clientX: 200,
      clientY: 100,
      deltaY: -1,
      preventDefault() { wheelPrevented = true; },
    });
    assert.equal(wheelPrevented, true);
    assert.ok(store.getViewport().xMax - store.getViewport().xMin < beforeZoom.xMax - beforeZoom.xMin);
  } finally {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
    if (originalGetComputedStyle === undefined) delete globalThis.getComputedStyle;
    else globalThis.getComputedStyle = originalGetComputedStyle;
    if (originalResizeObserver === undefined) delete globalThis.ResizeObserver;
    else globalThis.ResizeObserver = originalResizeObserver;
  }
});

test("Memory & Storage: MC, MR, M+, M-, MS, persistence, safe fallback", () => {
  const store = installMemoryStorage();
  const mem = createMemory();
  assert.equal(mem.recall().ok, false);

  assert.equal(mem.store("12.5").value, 12.5);
  assert.equal(mem.recall().value, 12.5);
  assert.equal(mem.add("0.5").value, 13);
  assert.equal(mem.subtract("20").value, -7);
  assert.equal(createMemory().getSnapshot().value, -7);

  mem.clear();
  assert.equal(store.has(MEMORY_STORAGE_KEY), false);

  writeJSON("k", { ok: true });
  assert.deepEqual(readJSON("k"), { ok: true });
  removeStorage("k");
  assert.equal(readJSON("k", null), null);
});

test("History: add, duplicate protection, remove, clear, and reload persistence", () => {
  installMemoryStorage();
  const history = createHistory({});
  assert.equal(history.add("2 + 2 =", "4"), true);
  assert.equal(history.add("2 + 2 =", "4"), false);

  const afterReload = createHistory({});
  assert.deepEqual(afterReload.getEntries(), [{ expression: "2 + 2 =", result: "4" }]);
  afterReload.removeAt(0);
  assert.deepEqual(afterReload.getEntries(), []);
  assert.equal(readJSON(HISTORY_STORAGE_KEY), null);

  afterReload.add("3 * 3 =", "9");
  afterReload.clear();
  assert.deepEqual(afterReload.getEntries(), []);
  assert.equal(readJSON(HISTORY_STORAGE_KEY), null);
});

test("Theme: toggle persists and a new UI instance restores the saved theme", () => {
  const previousDocument = globalThis.document;
  const values = installMemoryStorage();

  function createThemeDocument() {
    const attributes = new Map();
    const listeners = new Map();
    const label = { textContent: "" };
    const button = {
      setAttribute(name, value) { attributes.set(name, value); },
      addEventListener(type, callback) { listeners.set(type, callback); },
    };
    return {
      document: {
        documentElement: {
          setAttribute(name, value) { attributes.set(name, value); },
          getAttribute(name) { return attributes.get(name) ?? null; },
        },
        getElementById(id) {
          if (id === "theme-toggle") return button;
          return id === "theme-toggle-label" ? label : null;
        },
      },
      attributes,
      listeners,
      label,
    };
  }

  try {
    const firstPage = createThemeDocument();
    globalThis.document = firstPage.document;
    initTheme();
    firstPage.listeners.get("click")();
    assert.equal(firstPage.attributes.get("data-theme"), "light");
    assert.equal(values.get("calcx_theme"), "light");

    const afterReload = createThemeDocument();
    globalThis.document = afterReload.document;
    initTheme();
    assert.equal(afterReload.attributes.get("data-theme"), "light");
    assert.equal(afterReload.label.textContent, "Dark");
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

test("Storage failures: memory, history, themes, and preferences fail safely with feedback", () => {
  const previousStorage = globalThis.localStorage;
  const previousDocument = globalThis.document;
  globalThis.localStorage = {
    getItem() { throw new Error("storage unavailable"); },
    setItem() { throw new Error("storage full"); },
    removeItem() { throw new Error("storage unavailable"); },
  };

  try {
    assert.equal(readJSON("unavailable", "fallback"), "fallback");
    assert.equal(writeJSON("unavailable", { value: 1 }), false);
    assert.equal(removeStorage("unavailable"), false);

    const preservedValues = new Map([["existing", "keep this value"]]);
    globalThis.localStorage = {
      getItem(key) { return preservedValues.get(key) ?? null; },
      setItem() { throw new Error("storage full"); },
      removeItem() { throw new Error("storage unavailable"); },
    };
    assert.equal(writeStorage("existing", "replacement"), false);
    assert.equal(readStorage("existing"), "keep this value", "failed writes preserve existing values");

    globalThis.localStorage = {
      getItem() { throw new Error("storage unavailable"); },
      setItem() { throw new Error("storage full"); },
      removeItem() { throw new Error("storage unavailable"); },
    };
    const memory = createMemory();
    const stored = memory.store("12");
    assert.equal(stored.ok, true, "memory remains usable in this session");
    assert.equal(stored.storageOk, false);
    assert.equal(memory.getSnapshot().value, 12);
    assert.equal(memory.clear().storageOk, false);

    const storageErrors = [];
    const history = createHistory({ onStorageError: () => storageErrors.push("history") });
    assert.equal(history.add("2 + 2 =", "4"), true);
    assert.equal(history.getEntries().length, 1, "history remains available in this session");
    history.clear();
    assert.deepEqual(storageErrors, ["history", "history"]);

    const themeButtonListeners = new Map();
    const themeAttributes = new Map();
    const themeLabel = { textContent: "" };
    globalThis.document = {
      documentElement: {
        setAttribute(name, value) { themeAttributes.set(name, value); },
        getAttribute(name) { return themeAttributes.get(name) ?? null; },
      },
      getElementById(id) {
        if (id === "theme-toggle") {
          return {
            setAttribute(name, value) { themeAttributes.set(name, value); },
            addEventListener(type, callback) { themeButtonListeners.set(type, callback); },
          };
        }
        return id === "theme-toggle-label" ? themeLabel : null;
      },
    };
    const themeErrors = [];
    initTheme({ onStorageError: () => themeErrors.push("theme") });
    themeButtonListeners.get("click")();
    assert.equal(themeAttributes.get("data-theme"), "light", "theme still changes in the current session");
    assert.deepEqual(themeErrors, ["theme"]);

    const statusClasses = new Set(["hidden"]);
    const status = {
      textContent: "",
      classList: {
        add(name) { statusClasses.add(name); },
        remove(name) { statusClasses.delete(name); },
      },
    };
    const feedback = createStorageFeedback(status, { visibleMs: 5 });
    assert.equal(feedback.show(), true);
    assert.match(status.textContent, /couldn't save/i);
    assert.equal(statusClasses.has("hidden"), false);
    assert.equal(feedback.show(), false, "repeated failures are rate-limited");
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

test("Mode persistence: selected mode is stored and restored through safe storage", () => {
  const store = installMemoryStorage();
  assert.equal(writeStorage("calcx_mode_v1", "graph"), true);
  assert.equal(readStorage("calcx_mode_v1", "standard"), "graph");
  assert.equal(store.get("calcx_mode_v1"), "graph");
});

test("Mode Switcher: radio state, arrow navigation, Home/End, and focus", () => {
  const listeners = new Map();
  const selectedModes = [];
  const buttonList = ["standard", "scientific", "converter", "graph"].map((mode) => {
    const attributes = new Map([["aria-checked", mode === "standard" ? "true" : "false"]]);
    const classes = new Set();
    return {
      dataset: { mode },
      attributes,
      classes,
      tabIndex: mode === "standard" ? 0 : -1,
      focused: false,
      classList: {
        toggle(name, enabled) {
          if (enabled) classes.add(name);
          else classes.delete(name);
        },
      },
      getAttribute(name) { return attributes.get(name) ?? null; },
      setAttribute(name, value) { attributes.set(name, value); },
      focus() { this.focused = true; },
      closest() { return this; },
    };
  });
  const element = {
    querySelectorAll() { return buttonList; },
    addEventListener(type, callback) { listeners.set(type, callback); },
    removeEventListener(type) { listeners.delete(type); },
  };
  const switcher = bindModeSwitcher(element, (mode) => selectedModes.push(mode));

  function press(key, button) {
    let prevented = false;
    listeners.get("keydown")({
      key,
      target: button,
      preventDefault() { prevented = true; },
    });
    return prevented;
  }

  assert.equal(buttonList[0].getAttribute("aria-checked"), "true");
  assert.equal(buttonList[0].tabIndex, 0);
  assert.equal(buttonList[1].tabIndex, -1);

  assert.equal(press("ArrowRight", buttonList[0]), true);
  assert.equal(buttonList[1].focused, true);
  assert.equal(buttonList[1].getAttribute("aria-checked"), "true");
  assert.equal(buttonList[0].getAttribute("aria-checked"), "false");
  assert.equal(buttonList[1].tabIndex, 0);
  assert.equal(selectedModes.at(-1), "scientific");

  press("ArrowLeft", buttonList[1]);
  assert.equal(buttonList[0].focused, true);
  assert.equal(selectedModes.at(-1), "standard");

  press("ArrowUp", buttonList[0]);
  assert.equal(buttonList[3].focused, true);
  assert.equal(selectedModes.at(-1), "graph");

  press("Home", buttonList[3]);
  assert.equal(buttonList[0].focused, true);
  press("End", buttonList[0]);
  assert.equal(buttonList[3].focused, true);

  buttonList[1].focused = true;
  assert.equal(press("Enter", buttonList[1]), true);
  assert.equal(buttonList[1].getAttribute("aria-checked"), "true");
  assert.equal(buttonList[1].tabIndex, 0);
  assert.equal(buttonList[1].focused, true);
  assert.equal(selectedModes.at(-1), "scientific");

  listeners.get("click")({ target: buttonList[2] });
  assert.equal(buttonList[2].getAttribute("aria-checked"), "true");
  assert.equal(buttonList[2].tabIndex, 0);
  assert.equal(selectedModes.at(-1), "converter");

  switcher.unbind();
  assert.equal(listeners.size, 0);
});

test("Keyboard handler: Enter activates buttons without calculator evaluation", () => {
  const originalDocument = globalThis.document;
  let keydownHandler;
  globalThis.document = {
    addEventListener(type, callback) {
      if (type === "keydown") keydownHandler = callback;
    },
    removeEventListener() {},
  };

  try {
    let calculations = 0;
    const unbind = bindKeyboard({
      onNumber() {},
      onOperator() {},
      onScientific() {},
      onCalculate() { calculations += 1; },
      onDelete() {},
      onClear() {},
    });

    const modeRadio = {
      tagName: "BUTTON",
      closest(selector) {
        return selector === "button, [role='button']" ? this : null;
      },
    };
    let radioEnterPrevented = false;
    keydownHandler({
      key: "Enter",
      target: modeRadio,
      preventDefault() { radioEnterPrevented = true; },
    });

    assert.equal(calculations, 0, "Enter on a mode radio must not run calculator evaluation");
    assert.equal(radioEnterPrevented, false, "native mode-button Enter activation must remain enabled");

    let controlEnterPrevented = false;
    keydownHandler({
      key: "Enter",
      target: { tagName: "BUTTON", closest() { return this; } },
      preventDefault() { controlEnterPrevented = true; },
    });
    assert.equal(calculations, 0, "Enter on another control must not run calculator evaluation");
    assert.equal(controlEnterPrevented, false, "native button activation must not be prevented");

    let pageEnterPrevented = false;
    keydownHandler({
      key: "Enter",
      target: { tagName: "BODY" },
      preventDefault() { pageEnterPrevented = true; },
    });

    assert.equal(calculations, 1, "Enter away from the mode switcher must still calculate");
    assert.equal(pageEnterPrevented, true);
    unbind();
  } finally {
    if (originalDocument === undefined) {
      delete globalThis.document;
    } else {
      globalThis.document = originalDocument;
    }
  }
});

test("Static Safety & CSS Integrity: no eval/Function and valid CSS custom properties", () => {
  const jsFiles = [
    "js/app.js",
    "js/core/calculator.js",
    "js/core/converter.js",
    "js/core/expression.js",
    "js/core/graph.js",
    "js/core/memory.js",
    "js/core/scientific.js",
    "js/core/storage.js",
    "js/ui/converterUI.js",
    "js/ui/display.js",
    "js/ui/graphRenderer.js",
    "js/ui/graphUI.js",
    "js/ui/history.js",
    "js/ui/keyboard.js",
    "js/ui/memoryBar.js",
    "js/ui/modeSwitcher.js",
    "js/ui/storageFeedback.js",
    "js/ui/theme.js",
  ];

  for (const file of jsFiles) {
    const code = fs.readFileSync(file, "utf8");
    const nonCommentLines = code
      .split("\n")
      .filter((line) => !line.trim().startsWith("//"))
      .join("\n");
    assert.equal(/\beval\s*\(|new\s+Function\s*\(/.test(nonCommentLines), false, `Unsafe code in ${file}`);
  }

  const html = fs.readFileSync("index.html", "utf8");
  assert.match(html, /class="mode-switch" role="radiogroup" aria-label="Calculator mode"/);
  assert.equal((html.match(/role="radio"/g) || []).length, 4);
  assert.doesNotMatch(html, /role="tablist"|role="tab"|aria-selected=/);
  assert.match(html, /id="graph-canvas"[\s\S]*?aria-describedby="graph-keyboard-help"[\s\S]*?tabindex="0"/);
  assert.match(html, /id="graph-keyboard-help"[\s\S]*?Shift and press an arrow key[\s\S]*?coordinate inspection crosshair/);
  assert.match(html, /id="graph-coords" class="graph-coords" aria-live="polite"/);

  const themes = fs.readFileSync("css/themes.css", "utf8");
  const defined = new Set([...themes.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
  for (const cssFile of ["css/themes.css", "css/base.css", "css/components.css"]) {
    const css = fs.readFileSync(cssFile, "utf8");
    const open = (css.match(/\{/g) || []).length;
    const close = (css.match(/\}/g) || []).length;
    assert.equal(open, close, `Brace mismatch in ${cssFile}`);
    const missing = [...new Set([...css.matchAll(/var\((--[a-z0-9-]+)\)/g)].map((m) => m[1]))].filter(
      (v) => !defined.has(v)
    );
    assert.deepEqual(missing, [], `Missing vars in ${cssFile}`);
  }
});
