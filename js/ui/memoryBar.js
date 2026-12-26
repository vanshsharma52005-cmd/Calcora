// =========================================================
// Calcora Memory Bar UI Module
// Updates the memory indicator badge, empty/stored button
// states, and temporary feedback message in the display.
// =========================================================

export function createMemoryBar({
  barEl,
  indicatorEl,
  feedbackEl,
  onAction,
}) {
  let feedbackTimer = null;

  function showFeedback(message) {
    if (!feedbackEl) {
      return;
    }

    if (feedbackTimer) {
      clearTimeout(feedbackTimer);
      feedbackTimer = null;
    }

    feedbackEl.textContent = message;
    feedbackEl.classList.remove("hidden");

    feedbackTimer = setTimeout(() => {
      feedbackEl.textContent = "";
      feedbackEl.classList.add("hidden");
      feedbackTimer = null;
    }, 1800);
  }

  function render({ hasMemory, formatted }) {
    if (indicatorEl) {
      indicatorEl.classList.toggle("hidden", !hasMemory);
      if (hasMemory) {
        indicatorEl.textContent = `M ${formatted}`;
        indicatorEl.setAttribute("aria-label", `Stored in memory: ${formatted}`);
        indicatorEl.setAttribute("title", `Memory: ${formatted}`);
      } else {
        indicatorEl.textContent = "M";
        indicatorEl.removeAttribute("aria-label");
        indicatorEl.removeAttribute("title");
      }
    }

    if (barEl) {
      const clearBtn = barEl.querySelector('[data-memory="clear"]');
      const recallBtn = barEl.querySelector('[data-memory="recall"]');
      [clearBtn, recallBtn].forEach((btn) => {
        if (!btn) {
          return;
        }
        btn.classList.toggle("is-empty", !hasMemory);
        btn.setAttribute("aria-disabled", String(!hasMemory));
      });
    }
  }

  if (barEl && typeof onAction === "function") {
    barEl.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-memory]");
      if (!button) {
        return;
      }
      onAction(button.dataset.memory);
    });
  }

  return { render, showFeedback };
}
