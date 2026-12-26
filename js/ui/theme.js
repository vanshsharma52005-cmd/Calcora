// =========================================================
// Calcora Theme Controller (ES Module)
// Manages Dark (default) and Light themes and saves the
// user's preference via the shared safe storage helper.
// =========================================================

import { readStorage, writeStorage } from "../core/storage.js";

const THEME_STORAGE_KEY = "calcx_theme";
const DEFAULT_THEME = "dark";

function getSavedTheme() {
  const saved = readStorage(THEME_STORAGE_KEY, DEFAULT_THEME);
  return saved === "light" || saved === "dark" ? saved : DEFAULT_THEME;
}

export function applyTheme(theme) {
  const nextTheme = theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", nextTheme);

  const toggleButton = document.getElementById("theme-toggle");
  const label = document.getElementById("theme-toggle-label");

  if (!toggleButton) {
    return;
  }

  const isDark = nextTheme === "dark";
  toggleButton.setAttribute("aria-pressed", String(!isDark));
  toggleButton.setAttribute(
    "aria-label",
    isDark ? "Switch to light theme" : "Switch to dark theme"
  );

  if (label) {
    // Show the theme the user can switch TO
    label.textContent = isDark ? "Light" : "Dark";
  }
}

export function toggleTheme(onStorageError) {
  const current =
    document.documentElement.getAttribute("data-theme") || DEFAULT_THEME;
  const next = current === "dark" ? "light" : "dark";
  applyTheme(next);
  if (
    !writeStorage(THEME_STORAGE_KEY, next) &&
    typeof onStorageError === "function"
  ) {
    onStorageError();
  }
}

export function initTheme({ onStorageError } = {}) {
  applyTheme(getSavedTheme());

  const toggleButton = document.getElementById("theme-toggle");
  if (toggleButton) {
    toggleButton.addEventListener("click", () => toggleTheme(onStorageError));
  }
}
