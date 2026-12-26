// =========================================================
// Calcora HTML5 Canvas Graph Renderer & Interaction
// Draws coordinate grid, axes, origin, labels, curves,
// and crosshair. Handles pan, wheel zoom, and resize.
// =========================================================

import { calculateGridStep } from "../core/graph.js";

function formatTick(value) {
  if (Math.abs(value) < 1e-10) {
    return "0";
  }
  const abs = Math.abs(value);
  if (abs >= 1e5 || abs < 1e-3) {
    return value.toExponential(1).replace(/\.?0+e/, "e");
  }
  return String(Number(value.toPrecision(6)));
}

export function createGraphRenderer({
  canvas,
  store,
  onCursorMove,
  onCursorLeave,
}) {
  if (!canvas) {
    return { render() {}, resize() {}, announceCursorPosition() {} };
  }

  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let hoverScreen = null;
  let isDragging = false;
  let lastPointer = null;
  let keyboardAnnouncementTimer = null;

  function getThemeColors() {
    const styles = getComputedStyle(canvas);
    return {
      bg: styles.getPropertyValue("--bg-display").trim() || "#0b0e16",
      grid: styles.getPropertyValue("--border-subtle").trim() || "rgba(255,255,255,0.08)",
      axis: styles.getPropertyValue("--border-strong").trim() || "rgba(255,255,255,0.22)",
      label: styles.getPropertyValue("--text-muted").trim() || "#6c768d",
      crosshair: styles.getPropertyValue("--text-secondary").trim() || "#98a2b8",
    };
  }

  function worldToScreen(x, y, vp) {
    const sx = ((x - vp.xMin) / (vp.xMax - vp.xMin)) * width;
    const sy = ((vp.yMax - y) / (vp.yMax - vp.yMin)) * height;
    return { sx, sy };
  }

  function screenToWorld(sx, sy, vp) {
    const x = vp.xMin + (sx / width) * (vp.xMax - vp.xMin);
    const y = vp.yMax - (sy / height) * (vp.yMax - vp.yMin);
    return { x, y };
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    render();
  }

  function render() {
    if (!ctx || width <= 0 || height <= 0) {
      return;
    }

    const vp = store.getViewport();
    const colors = getThemeColors();

    // 1. Background
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, width, height);

    // 2. Grid lines
    const xStep = calculateGridStep(vp.xMax - vp.xMin);
    const yStep = calculateGridStep(vp.yMax - vp.yMin);

    ctx.lineWidth = 1;
    ctx.strokeStyle = colors.grid;

    const firstX = Math.ceil(vp.xMin / xStep) * xStep;
    for (let x = firstX; x <= vp.xMax; x += xStep) {
      const { sx } = worldToScreen(x, 0, vp);
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, height);
      ctx.stroke();
    }

    const firstY = Math.ceil(vp.yMin / yStep) * yStep;
    for (let y = firstY; y <= vp.yMax; y += yStep) {
      const { sy } = worldToScreen(0, y, vp);
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(width, sy);
      ctx.stroke();
    }

    // 3. Axes & origin
    const origin = worldToScreen(0, 0, vp);
    ctx.strokeStyle = colors.axis;
    ctx.lineWidth = 1.5;

    if (origin.sy >= 0 && origin.sy <= height) {
      ctx.beginPath();
      ctx.moveTo(0, origin.sy);
      ctx.lineTo(width, origin.sy);
      ctx.stroke();
    }

    if (origin.sx >= 0 && origin.sx <= width) {
      ctx.beginPath();
      ctx.moveTo(origin.sx, 0);
      ctx.lineTo(origin.sx, height);
      ctx.stroke();
    }

    // Origin dot
    if (
      origin.sx >= -6 &&
      origin.sx <= width + 6 &&
      origin.sy >= -6 &&
      origin.sy <= height + 6
    ) {
      ctx.fillStyle = colors.axis;
      ctx.beginPath();
      ctx.arc(origin.sx, origin.sy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Numeric axis labels
    ctx.fillStyle = colors.label;
    ctx.font = '11px "JetBrains Mono", ui-monospace, monospace';

    const labelYPos =
      origin.sy >= 16 && origin.sy <= height - 18
        ? origin.sy + 14
        : origin.sy < 16
          ? 14
          : height - 8;

    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    for (let x = firstX; x <= vp.xMax; x += xStep) {
      if (Math.abs(x) < xStep * 0.25) {
        continue;
      }
      const { sx } = worldToScreen(x, 0, vp);
      if (sx > 18 && sx < width - 18) {
        ctx.fillText(formatTick(x), sx, labelYPos);
      }
    }

    const labelXPos =
      origin.sx >= 32 && origin.sx <= width - 12
        ? origin.sx - 6
        : origin.sx < 32
          ? 28
          : width - 8;

    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let y = firstY; y <= vp.yMax; y += yStep) {
      if (Math.abs(y) < yStep * 0.25) {
        continue;
      }
      const { sy } = worldToScreen(0, y, vp);
      if (sy > 12 && sy < height - 12) {
        ctx.fillText(formatTick(y), labelXPos, sy);
      }
    }

    // 5. Function curves
    const sampleCount = Math.max(300, Math.min(900, Math.round(width * 1.4)));
    const curves = store.sampleAll(sampleCount);

    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    curves.forEach((curve) => {
      ctx.strokeStyle = curve.color;
      curve.segments.forEach((segment) => {
        if (segment.length < 2) {
          return;
        }
        ctx.beginPath();
        segment.forEach((pt, idx) => {
          const { sx, sy } = worldToScreen(pt.x, pt.y, vp);
          if (idx === 0) {
            ctx.moveTo(sx, sy);
          } else {
            ctx.lineTo(sx, sy);
          }
        });
        ctx.stroke();
      });
    });

    // 6. Interactive crosshair
    if (hoverScreen && !isDragging) {
      ctx.save();
      ctx.strokeStyle = colors.crosshair;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);

      ctx.beginPath();
      ctx.moveTo(hoverScreen.sx, 0);
      ctx.lineTo(hoverScreen.sx, height);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, hoverScreen.sy);
      ctx.lineTo(width, hoverScreen.sy);
      ctx.stroke();
      ctx.restore();
    }
  }

  function getCursorWorldPosition() {
    if (!hoverScreen || width <= 0 || height <= 0) {
      return null;
    }
    return screenToWorld(hoverScreen.sx, hoverScreen.sy, store.getViewport());
  }

  function queueKeyboardCoordinateAnnouncement() {
    if (keyboardAnnouncementTimer) {
      clearTimeout(keyboardAnnouncementTimer);
    }

    keyboardAnnouncementTimer = setTimeout(() => {
      keyboardAnnouncementTimer = null;
      const world = getCursorWorldPosition();
      if (world && typeof onCursorMove === "function") {
        onCursorMove(world);
      }
    }, 300);
  }

  function handleCanvasFocus() {
    if (width <= 0 || height <= 0) {
      return;
    }
    hoverScreen = { sx: width / 2, sy: height / 2 };
    render();
    announceCursorPosition();
  }

  function announceCursorPosition() {
    const world = getCursorWorldPosition();
    if (world && typeof onCursorMove === "function") {
      onCursorMove(world);
    }
  }

  function handleCanvasKeydown(event) {
    const horizontal = event.key === "ArrowLeft" || event.key === "ArrowRight";
    const vertical = event.key === "ArrowUp" || event.key === "ArrowDown";
    if ((!horizontal && !vertical) || width <= 0 || height <= 0) {
      return;
    }

    event.preventDefault();
    const viewport = store.getViewport();
    const xStep = (viewport.xMax - viewport.xMin) / 10;
    const yStep = (viewport.yMax - viewport.yMin) / 10;

    if (event.shiftKey) {
      if (!hoverScreen) {
        hoverScreen = { sx: width / 2, sy: height / 2 };
      }
      const xDirection = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      const yDirection = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
      const nextX = hoverScreen.sx + xDirection * (width / 10);
      const nextY = hoverScreen.sy + yDirection * (height / 10);
      hoverScreen = {
        sx: Math.max(0, Math.min(width, nextX)),
        sy: Math.max(0, Math.min(height, nextY)),
      };
    } else {
      const xDirection = event.key === "ArrowRight" ? -1 : event.key === "ArrowLeft" ? 1 : 0;
      const yDirection = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
      const dx = xDirection * xStep;
      const dy = yDirection * yStep;
      store.pan(dx, dy);
      if (!hoverScreen) {
        hoverScreen = { sx: width / 2, sy: height / 2 };
      }
    }

    render();
    queueKeyboardCoordinateAnnouncement();
  }

  function getPointerOffset(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      sx: event.clientX - rect.left,
      sy: event.clientY - rect.top,
    };
  }

  canvas.addEventListener("pointerdown", (event) => {
    isDragging = true;
    lastPointer = getPointerOffset(event);
    canvas.classList.add("is-panning");
    if (typeof canvas.setPointerCapture === "function") {
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if synthetic event
      }
    }
  });

  canvas.addEventListener("focus", handleCanvasFocus);
  canvas.addEventListener("keydown", handleCanvasKeydown);
  canvas.addEventListener("blur", () => {
    if (keyboardAnnouncementTimer) {
      clearTimeout(keyboardAnnouncementTimer);
      keyboardAnnouncementTimer = null;
    }
  });

  canvas.addEventListener("pointermove", (event) => {
    if (width <= 0 || height <= 0) {
      return;
    }

    const pos = getPointerOffset(event);
    hoverScreen = pos;

    if (isDragging && lastPointer) {
      const vp = store.getViewport();
      const dxPx = pos.sx - lastPointer.sx;
      const dyPx = pos.sy - lastPointer.sy;
      const dxWorld = -(dxPx / width) * (vp.xMax - vp.xMin);
      const dyWorld = (dyPx / height) * (vp.yMax - vp.yMin);
      store.pan(dxWorld, dyWorld);
      lastPointer = pos;
      render();
    } else {
      render();
    }

    if (typeof onCursorMove === "function") {
      const vp = store.getViewport();
      const world = screenToWorld(pos.sx, pos.sy, vp);
      onCursorMove(world);
    }
  });

  function stopDrag(event) {
    if (!isDragging) {
      return;
    }
    isDragging = false;
    lastPointer = null;
    canvas.classList.remove("is-panning");
    if (event && typeof canvas.releasePointerCapture === "function") {
      try {
        canvas.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore
      }
    }
    render();
  }

  canvas.addEventListener("pointerup", stopDrag);
  canvas.addEventListener("pointercancel", stopDrag);

  canvas.addEventListener("pointerleave", () => {
    hoverScreen = null;
    if (!isDragging) {
      render();
    }
    if (typeof onCursorLeave === "function") {
      onCursorLeave();
    }
  });

  canvas.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      if (width <= 0 || height <= 0) {
        return;
      }
      const pos = getPointerOffset(event);
      const vp = store.getViewport();
      const world = screenToWorld(pos.sx, pos.sy, vp);
      const factor = event.deltaY < 0 ? 0.88 : 1 / 0.88;
      store.zoomAt(factor, world.x, world.y);
      render();
      if (typeof onCursorMove === "function") {
        onCursorMove(screenToWorld(pos.sx, pos.sy, store.getViewport()));
      }
    },
    { passive: false }
  );

  if (typeof ResizeObserver !== "undefined") {
    const observer = new ResizeObserver(() => resize());
    observer.observe(canvas);
  } else {
    window.addEventListener("resize", resize);
  }

  return { render, resize, announceCursorPosition };
}
