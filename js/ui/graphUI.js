// =========================================================
// Calcora Graph UI Module
// Manages the function list (up to 5), expression input,
// validation feedback, presets, DEG/RAD & zoom controls.
// =========================================================

import { createGraphStore } from "../core/graph.js";
import { createGraphRenderer } from "./graphRenderer.js";

function formatCoord(value) {
  if (Math.abs(value) < 1e-6) {
    return "0.00";
  }
  if (Math.abs(value) >= 1e4 || Math.abs(value) < 1e-2) {
    return value.toExponential(2);
  }
  return value.toFixed(2);
}

export function createGraphUI({
  formEl,
  inputEl,
  errorEl,
  listEl,
  emptyEl,
  presetsContainer,
  angleButton,
  zoomInButton,
  zoomOutButton,
  resetButton,
  coordsEl,
  canvas,
}) {
  const store = createGraphStore();

  const renderer = createGraphRenderer({
    canvas,
    store,
    onCursorMove: ({ x, y }) => {
      if (coordsEl) {
        coordsEl.textContent = `x: ${formatCoord(x)}, y: ${formatCoord(y)}`;
      }
    },
    onCursorLeave: () => {
      if (coordsEl) {
        coordsEl.textContent = "Hover or drag graph to inspect";
      }
    },
  });

  function showError(message) {
    if (!errorEl) {
      return;
    }
    errorEl.textContent = message;
    errorEl.classList.toggle("hidden", !message);
  }

  function renderAngleButton() {
    if (!angleButton) {
      return;
    }
    const mode = store.getAngleMode();
    angleButton.textContent = mode;
    angleButton.setAttribute(
      "aria-label",
      `Graph angle mode: ${mode}. Click to switch.`
    );
  }

  function renderFunctionList() {
    if (!listEl) {
      return;
    }

    const items = store.getFunctions();
    listEl.innerHTML = "";

    if (emptyEl) {
      emptyEl.classList.toggle("hidden", items.length > 0);
    }

    items.forEach((fn, idx) => {
      const li = document.createElement("li");
      li.className = "graph-fn-item";
      if (!fn.enabled) {
        li.classList.add("is-disabled");
      }

      const left = document.createElement("label");
      left.className = "graph-fn-toggle";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = fn.enabled;
      checkbox.setAttribute("aria-label", `Toggle ${fn.expression}`);
      checkbox.addEventListener("change", () => {
        store.toggleFunction(fn.id);
        renderFunctionList();
        renderer.render();
      });

      const swatch = document.createElement("span");
      swatch.className = "graph-fn-swatch";
      swatch.style.backgroundColor = fn.color;

      const labelText = document.createElement("span");
      labelText.className = "graph-fn-expr";
      labelText.textContent = `f${idx + 1}(x) = ${fn.expression}`;

      left.appendChild(checkbox);
      left.appendChild(swatch);
      left.appendChild(labelText);

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "history-item-btn history-item-remove";
      removeBtn.textContent = "×";
      removeBtn.setAttribute("aria-label", `Remove ${fn.expression}`);
      removeBtn.addEventListener("click", () => {
        store.removeFunction(fn.id);
        showError("");
        renderFunctionList();
        renderer.render();
      });

      li.appendChild(left);
      li.appendChild(removeBtn);
      listEl.appendChild(li);
    });
  }

  function addExpression(rawExpression) {
    const res = store.addFunction(rawExpression);
    if (!res.ok) {
      showError(res.error);
      return false;
    }
    showError("");
    renderFunctionList();
    renderer.render();
    return true;
  }

  function init() {
    // Seed a clean starter curve so the graph is immediately useful
    store.addFunction("x^2");
    renderAngleButton();
    renderFunctionList();

    if (formEl && inputEl) {
      formEl.addEventListener("submit", (event) => {
        event.preventDefault();
        if (addExpression(inputEl.value)) {
          inputEl.value = "";
        }
      });

      inputEl.addEventListener("input", () => {
        showError("");
      });
    }

    if (presetsContainer) {
      presetsContainer.addEventListener("click", (event) => {
        const btn = event.target.closest("button[data-preset]");
        if (!btn) {
          return;
        }
        addExpression(btn.dataset.preset);
      });
    }

    if (angleButton) {
      angleButton.addEventListener("click", () => {
        store.toggleAngleMode();
        renderAngleButton();
        renderer.render();
      });
    }

    if (zoomInButton) {
      zoomInButton.addEventListener("click", () => {
        store.zoomIn();
        renderer.render();
        renderer.announceCursorPosition();
      });
    }

    if (zoomOutButton) {
      zoomOutButton.addEventListener("click", () => {
        store.zoomOut();
        renderer.render();
        renderer.announceCursorPosition();
      });
    }

    if (resetButton) {
      resetButton.addEventListener("click", () => {
        store.resetViewport();
        renderer.render();
        renderer.announceCursorPosition();
      });
    }
  }

  function refresh() {
    renderer.resize();
  }

  return { init, refresh, addExpression };
}
