// =========================================================
// Calcora Storage Feedback
// Shows one accessible, shared notice when a preference or
// user value could not be saved to browser storage.
// =========================================================

const STORAGE_WARNING =
  "Calcora couldn't save this change. It may not be available after reload.";

export function createStorageFeedback(
  element,
  { cooldownMs = 5000, visibleMs = 4000 } = {}
) {
  let lastShownAt = -Infinity;
  let hideTimer = null;

  function show() {
    if (!element) {
      return false;
    }

    const now = Date.now();
    if (now - lastShownAt < cooldownMs) {
      return false;
    }
    lastShownAt = now;

    if (hideTimer) {
      clearTimeout(hideTimer);
    }
    element.textContent = STORAGE_WARNING;
    element.classList.remove("hidden");
    hideTimer = setTimeout(() => {
      element.textContent = "";
      element.classList.add("hidden");
      hideTimer = null;
    }, visibleMs);
    return true;
  }

  return { show };
}
