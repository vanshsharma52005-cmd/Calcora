// =========================================================
// Calcora Application Entry Point (ES Module)
// Connects Standard & Scientific calculators, Memory,
// History, Theme, Display, and Keyboard UI modules.
// =========================================================

import { createCalculator } from "./core/calculator.js";
import { createMemory } from "./core/memory.js";
import { createScientificCalculator } from "./core/scientific.js";
import { readStorage, writeStorage } from "./core/storage.js";
import { createConverterUI } from "./ui/converterUI.js";
import { createDisplay } from "./ui/display.js";
import { createGraphUI } from "./ui/graphUI.js";
import { createHistory } from "./ui/history.js";
import { bindKeyboard } from "./ui/keyboard.js";
import { createMemoryBar } from "./ui/memoryBar.js";
import { bindModeSwitcher } from "./ui/modeSwitcher.js";
import { initTheme } from "./ui/theme.js";
import { createStorageFeedback } from "./ui/storageFeedback.js";

const MODE_STORAGE_KEY = "calcx_mode_v1";

function initApp() {
  const storageFeedback = createStorageFeedback(
    document.getElementById("storage-feedback")
  );

  // 1. Initialize dark/light theme controller
  initTheme({ onStorageError: storageFeedback.show });

  // 2. Select DOM elements
  const previousOperandEl = document.getElementById("previous-operand");
  const currentOperandEl = document.getElementById("current-operand");
  const buttonsContainer = document.querySelector(".buttons");
  const calculatorSectionEl = document.querySelector(".calculator");
  const converterPanelEl = document.getElementById("converter-panel");
  const graphPanelEl = document.getElementById("graph-panel");
  const historySectionEl = document.querySelector(".history");
  const modeSwitchEl = document.querySelector(".mode-switch");
  const scientificPadEl = document.querySelector(".scientific-pad");
  const angleIndicatorEl = document.getElementById("angle-indicator");
  const angleToggleEl = document.getElementById("angle-toggle");
  const memoryBarEl = document.querySelector(".memory-bar");
  const memoryIndicatorEl = document.getElementById("memory-indicator");
  const memoryFeedbackEl = document.getElementById("memory-feedback");
  const historyListEl = document.getElementById("history-list");
  const historyEmptyEl = document.getElementById("history-empty");
  const clearHistoryButton = document.getElementById("clear-history");
  const historyCountEl = document.getElementById("history-count");

  // 3. Create UI and core module instances
  const display = createDisplay({
    previousEl: previousOperandEl,
    currentEl: currentOperandEl,
  });

  const history = createHistory({
    listEl: historyListEl,
    emptyEl: historyEmptyEl,
    clearButton: clearHistoryButton,
    countEl: historyCountEl,
    onStorageError: storageFeedback.show,
  });

  const memory = createMemory();

  const handleCalculate = ({ expression, result }) => {
    history.add(expression, result);
  };

  const standardCalculator = createCalculator({ onCalculate: handleCalculate });
  const scientificCalculator = createScientificCalculator({
    onCalculate: handleCalculate,
  });

  const savedMode = readStorage(MODE_STORAGE_KEY, "standard");
  let activeMode =
    savedMode === "scientific" ||
    savedMode === "converter" ||
    savedMode === "graph"
      ? savedMode
      : "standard";

  const converterUI = createConverterUI({
    categorySelect: document.getElementById("converter-category"),
    fromSelect: document.getElementById("converter-from"),
    toSelect: document.getElementById("converter-to"),
    inputEl: document.getElementById("converter-input"),
    outputEl: document.getElementById("converter-output"),
    summaryEl: document.getElementById("converter-summary"),
    noteEl: document.getElementById("converter-note"),
    swapButton: document.getElementById("converter-swap"),
    clearButton: document.getElementById("converter-clear"),
    copyButton: document.getElementById("converter-copy"),
  });
  converterUI.init();

  const graphUI = createGraphUI({
    formEl: document.getElementById("graph-form"),
    inputEl: document.getElementById("graph-input"),
    errorEl: document.getElementById("graph-error"),
    listEl: document.getElementById("graph-list"),
    emptyEl: document.getElementById("graph-empty"),
    presetsContainer: document.querySelector(".graph-presets"),
    angleButton: document.getElementById("graph-angle-toggle"),
    zoomInButton: document.getElementById("graph-zoom-in"),
    zoomOutButton: document.getElementById("graph-zoom-out"),
    resetButton: document.getElementById("graph-reset"),
    coordsEl: document.getElementById("graph-coords"),
    canvas: document.getElementById("graph-canvas"),
  });
  graphUI.init();

  function getActiveCalculator() {
    return activeMode === "scientific"
      ? scientificCalculator
      : standardCalculator;
  }

  function renderAngleState(angleMode) {
    if (angleToggleEl) {
      angleToggleEl.textContent = angleMode;
    }
    if (angleIndicatorEl) {
      angleIndicatorEl.textContent = angleMode;
      angleIndicatorEl.classList.toggle("hidden", activeMode !== "scientific");
      angleIndicatorEl.setAttribute(
        "aria-label",
        angleMode === "DEG" ? "Angle mode: Degrees" : "Angle mode: Radians"
      );
    }
  }

  function applyMode(nextMode) {
    activeMode =
      nextMode === "scientific" ||
      nextMode === "converter" ||
      nextMode === "graph"
        ? nextMode
        : "standard";
    if (!writeStorage(MODE_STORAGE_KEY, activeMode)) {
      storageFeedback.show();
    }

    modeSwitcher.render(activeMode);

    const isConverter = activeMode === "converter";
    const isGraph = activeMode === "graph";
    if (calculatorSectionEl) {
      calculatorSectionEl.classList.toggle("hidden", isConverter || isGraph);
    }
    if (converterPanelEl) {
      converterPanelEl.classList.toggle("hidden", !isConverter);
    }
    if (graphPanelEl) {
      graphPanelEl.classList.toggle("hidden", !isGraph);
    }
    if (historySectionEl) {
      historySectionEl.classList.toggle("hidden", isGraph);
    }
    if (scientificPadEl) {
      scientificPadEl.classList.toggle("hidden", activeMode !== "scientific");
    }

    const snapshot = getActiveCalculator().getSnapshot();
    renderAngleState(scientificCalculator.getSnapshot().angleMode);
    display.render(snapshot);

    if (isGraph) {
      graphUI.refresh();
    }
  }

  // Redraw graph canvas when theme changes so grid/axis colors update immediately
  const themeToggleEl = document.getElementById("theme-toggle");
  if (themeToggleEl) {
    themeToggleEl.addEventListener("click", () => {
      if (activeMode === "graph") {
        graphUI.refresh();
      }
    });
  }

  // 4. Mode Switcher radio group and its arrow-key navigation
  const modeSwitcher = bindModeSwitcher(modeSwitchEl, applyMode);

  // 5. Connect Memory Bar actions (works in both Standard and Scientific modes)
  const memoryBar = createMemoryBar({
    barEl: memoryBarEl,
    indicatorEl: memoryIndicatorEl,
    feedbackEl: memoryFeedbackEl,
    onAction: (action) => {
      const activeCalc = getActiveCalculator();
      const currentDisplayValue = activeCalc.getSnapshot().currentOperand;

      if (action === "clear") {
        const res = memory.clear();
        memoryBar.render(res);
        memoryBar.showFeedback(
          res.storageOk
            ? res.hadMemory
              ? "Memory cleared"
              : "Memory is empty"
            : "Memory not saved"
        );
      } else if (action === "recall") {
        const res = memory.recall();
        if (!res.ok) {
          memoryBar.showFeedback("Memory is empty");
          return;
        }
        display.render(activeCalc.setCurrentValue(res.value));
        memoryBar.showFeedback("Recalled");
      } else if (action === "store") {
        const res = memory.store(currentDisplayValue);
        if (!res.ok) {
          memoryBar.showFeedback("Nothing to store");
          return;
        }
        memoryBar.render(res);
        memoryBar.showFeedback(res.storageOk ? "Stored" : "Memory not saved");
      } else if (action === "add") {
        const res = memory.add(currentDisplayValue);
        if (!res.ok) {
          memoryBar.showFeedback("Invalid value");
          return;
        }
        memoryBar.render(res);
        memoryBar.showFeedback(
          res.storageOk ? `M = ${res.formatted}` : "Memory not saved"
        );
      } else if (action === "subtract") {
        const res = memory.subtract(currentDisplayValue);
        if (!res.ok) {
          memoryBar.showFeedback("Invalid value");
          return;
        }
        memoryBar.render(res);
        memoryBar.showFeedback(
          res.storageOk ? `M = ${res.formatted}` : "Memory not saved"
        );
      }
    },
  });

  // Helper functions routed to whichever calculator mode is active
  const actions = {
    number: (value) => {
      if (activeMode === "converter" || activeMode === "graph") {
        return;
      }
      display.render(getActiveCalculator().appendNumber(value));
    },
    operator: (op) => {
      if (activeMode === "converter" || activeMode === "graph") {
        return;
      }
      if (activeMode === "scientific") {
        display.render(scientificCalculator.appendOperator(op));
      } else {
        display.render(standardCalculator.chooseOperator(op));
      }
    },
    scientific: (token) => {
      if (activeMode !== "scientific") {
        return;
      }
      if (token === "angle") {
        const snap = scientificCalculator.toggleAngleMode();
        renderAngleState(snap.angleMode);
        display.render(snap);
        return;
      }
      if (token === "^") {
        display.render(scientificCalculator.appendOperator("^"));
        return;
      }
      display.render(scientificCalculator.appendScientific(token));
    },
    calculate: () => {
      if (activeMode === "converter" || activeMode === "graph") {
        return;
      }
      display.render(getActiveCalculator().calculate());
    },
    delete: () => {
      if (activeMode === "converter" || activeMode === "graph") {
        return;
      }
      display.render(getActiveCalculator().deleteLast());
    },
    clear: () => {
      if (activeMode === "converter" || activeMode === "graph") {
        return;
      }
      display.render(getActiveCalculator().clear());
    },
  };

  // 6. Connect Scientific keypad clicks
  if (scientificPadEl) {
    scientificPadEl.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-sci]");
      if (!button) {
        return;
      }
      actions.scientific(button.dataset.sci);
    });
  }

  // 7. Connect main keypad clicks via event delegation
  if (buttonsContainer) {
    buttonsContainer.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) {
        return;
      }

      if (button.dataset.number !== undefined) {
        actions.number(button.dataset.number);
      } else if (button.dataset.operator !== undefined) {
        actions.operator(button.dataset.operator);
      } else if (button.dataset.action === "clear") {
        actions.clear();
      } else if (button.dataset.action === "delete") {
        actions.delete();
      } else if (button.dataset.action === "equals") {
        actions.calculate();
      }
    });
  }

  // 8. Connect physical keyboard shortcuts
  bindKeyboard({
    onNumber: actions.number,
    onOperator: actions.operator,
    onScientific: actions.scientific,
    onCalculate: actions.calculate,
    onDelete: actions.delete,
    onClear: actions.clear,
  });

  // 9. Render initial state
  applyMode(activeMode);
  memoryBar.render(memory.getSnapshot());
  history.render();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}
