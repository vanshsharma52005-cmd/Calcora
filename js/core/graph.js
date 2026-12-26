// =========================================================
// Calcora Pure Graph Data & Sampling Module
// Manages function list (max 5), viewport math, grid ticks,
// and safe curve sampling with discontinuity detection.
// Contains ZERO DOM or Canvas code.
// =========================================================

import { compileExpression } from "./expression.js";

export const MAX_GRAPH_FUNCTIONS = 5;

export const GRAPH_COLORS = [
  "#6366f1", // Electric Indigo
  "#10b981", // Emerald
  "#f59e0b", // Amber
  "#ec4899", // Rose
  "#06b6d4", // Cyan
];

export const DEFAULT_VIEWPORT = {
  xMin: -10,
  xMax: 10,
  yMin: -6.5,
  yMax: 6.5,
};

const MIN_SPAN = 1e-4;
const MAX_SPAN = 1e6;
const MAX_SAMPLES = 1000;
const MIN_SAMPLES = 120;

export function createDefaultViewport() {
  return { ...DEFAULT_VIEWPORT };
}

export function calculateGridStep(span) {
  if (!Number.isFinite(span) || span <= 0) {
    return 1;
  }
  const roughStep = span / 8;
  const power = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const fraction = roughStep / power;

  if (fraction < 1.5) {
    return 1 * power;
  }
  if (fraction < 3.5) {
    return 2 * power;
  }
  if (fraction < 7.5) {
    return 5 * power;
  }
  return 10 * power;
}

export function zoomViewport(
  viewport,
  factor,
  centerX = (viewport.xMin + viewport.xMax) / 2,
  centerY = (viewport.yMin + viewport.yMax) / 2
) {
  const xSpan = viewport.xMax - viewport.xMin;
  const ySpan = viewport.yMax - viewport.yMin;
  const nextXSpan = xSpan * factor;
  const nextYSpan = ySpan * factor;

  if (
    nextXSpan < MIN_SPAN ||
    nextYSpan < MIN_SPAN ||
    nextXSpan > MAX_SPAN ||
    nextYSpan > MAX_SPAN
  ) {
    return { ...viewport };
  }

  const xRatio = (centerX - viewport.xMin) / xSpan;
  const yRatio = (centerY - viewport.yMin) / ySpan;

  return {
    xMin: centerX - xRatio * nextXSpan,
    xMax: centerX + (1 - xRatio) * nextXSpan,
    yMin: centerY - yRatio * nextYSpan,
    yMax: centerY + (1 - yRatio) * nextYSpan,
  };
}

export function panViewport(viewport, dxWorld, dyWorld) {
  return {
    xMin: viewport.xMin + dxWorld,
    xMax: viewport.xMax + dxWorld,
    yMin: viewport.yMin + dyWorld,
    yMax: viewport.yMax + dyWorld,
  };
}

// Samples a compiled expression across [xMin, xMax] and splits segments at
// domain gaps, non-finite values, or asymptote jumps.
export function sampleFunction(
  compiled,
  { xMin, xMax, yMin, yMax, sampleCount = 600, angleMode = "RAD" }
) {
  if (!compiled || typeof compiled.evaluate !== "function") {
    return { segments: [] };
  }

  const count = Math.min(Math.max(Math.round(sampleCount), MIN_SAMPLES), MAX_SAMPLES);
  const xSpan = xMax - xMin;
  const ySpan = yMax - yMin;
  if (xSpan <= 0 || ySpan <= 0) {
    return { segments: [] };
  }

  const segments = [];
  let currentSegment = [];
  let prevPoint = null;

  for (let i = 0; i < count; i++) {
    const x = xMin + (i / (count - 1)) * xSpan;
    const res = compiled.evaluate(x, { angleMode });

    if (!res.ok || !Number.isFinite(res.value)) {
      if (currentSegment.length > 0) {
        segments.push(currentSegment);
        currentSegment = [];
      }
      prevPoint = null;
      continue;
    }

    const y = res.value;

    // Break across vertical asymptotes (e.g. 1/x or tan(x)) where y jumps
    // wildly across opposite sides of the visible viewport
    if (prevPoint !== null) {
      const jump = Math.abs(y - prevPoint.y);
      const crossedViewport =
        (prevPoint.y < yMin && y > yMax) || (prevPoint.y > yMax && y < yMin);

      if (crossedViewport || (jump > ySpan * 3 && (y < yMin - ySpan || y > yMax + ySpan))) {
        if (currentSegment.length > 0) {
          segments.push(currentSegment);
          currentSegment = [];
        }
      }
    }

    const point = { x, y };
    currentSegment.push(point);
    prevPoint = point;
  }

  if (currentSegment.length > 0) {
    segments.push(currentSegment);
  }

  return { segments };
}

export function createGraphStore() {
  let functions = [];
  let nextId = 1;
  let angleMode = "RAD";
  let viewport = createDefaultViewport();

  function pickColor() {
    const used = new Set(functions.map((fn) => fn.color));
    return GRAPH_COLORS.find((c) => !used.has(c)) || GRAPH_COLORS[functions.length % GRAPH_COLORS.length];
  }

  function addFunction(rawExpression) {
    if (functions.length >= MAX_GRAPH_FUNCTIONS) {
      return {
        ok: false,
        error: `Maximum ${MAX_GRAPH_FUNCTIONS} functions allowed`,
      };
    }

    const trimmed = typeof rawExpression === "string" ? rawExpression.trim() : "";
    if (!trimmed) {
      return { ok: false, error: "Enter a function of x (e.g. x^2)" };
    }

    const compiled = compileExpression(trimmed, { allowVariable: true });
    if (!compiled.ok) {
      return { ok: false, error: compiled.error };
    }

    const entry = {
      id: nextId++,
      expression: trimmed,
      color: pickColor(),
      enabled: true,
      compiled,
    };

    functions.push(entry);
    return { ok: true, entry };
  }

  function removeFunction(id) {
    functions = functions.filter((fn) => fn.id !== id);
  }

  function toggleFunction(id) {
    const target = functions.find((fn) => fn.id === id);
    if (target) {
      target.enabled = !target.enabled;
    }
  }

  function setAngleMode(mode) {
    angleMode = mode === "DEG" ? "DEG" : "RAD";
    return angleMode;
  }

  function toggleAngleMode() {
    angleMode = angleMode === "RAD" ? "DEG" : "RAD";
    return angleMode;
  }

  function getAngleMode() {
    return angleMode;
  }

  function getFunctions() {
    return functions.map((fn) => ({ ...fn }));
  }

  function getViewport() {
    return { ...viewport };
  }

  function setViewport(nextViewport) {
    viewport = { ...nextViewport };
  }

  function zoomIn() {
    viewport = zoomViewport(viewport, 0.75);
    return getViewport();
  }

  function zoomOut() {
    viewport = zoomViewport(viewport, 1 / 0.75);
    return getViewport();
  }

  function zoomAt(factor, centerX, centerY) {
    viewport = zoomViewport(viewport, factor, centerX, centerY);
    return getViewport();
  }

  function pan(dxWorld, dyWorld) {
    viewport = panViewport(viewport, dxWorld, dyWorld);
    return getViewport();
  }

  function resetViewport() {
    viewport = createDefaultViewport();
    return getViewport();
  }

  function sampleAll(sampleCount = 600) {
    return functions
      .filter((fn) => fn.enabled)
      .map((fn) => ({
        id: fn.id,
        color: fn.color,
        expression: fn.expression,
        ...sampleFunction(fn.compiled, {
          ...viewport,
          sampleCount,
          angleMode,
        }),
      }));
  }

  return {
    addFunction,
    removeFunction,
    toggleFunction,
    setAngleMode,
    toggleAngleMode,
    getAngleMode,
    getFunctions,
    getViewport,
    setViewport,
    zoomIn,
    zoomOut,
    zoomAt,
    pan,
    resetViewport,
    sampleAll,
  };
}
