// =========================================================
// Calcora History UI Module
// Persists up to 50 validated calculations in localStorage,
// displays newest entries first, and provides copy/remove UX.
// =========================================================

import { readJSON, removeStorage, writeJSON } from "../core/storage.js";

export const HISTORY_STORAGE_KEY = "calcx_history_v1";
export const MAX_HISTORY_ENTRIES = 50;

function isValidEntry(entry) {
  if (!entry || typeof entry !== "object") {
    return false;
  }

  const { expression, result } = entry;
  if (typeof expression !== "string" || typeof result !== "string") {
    return false;
  }

  return expression.trim().length > 0 && result.trim().length > 0;
}

function sanitizeEntries(rawEntries) {
  if (!Array.isArray(rawEntries)) {
    return [];
  }

  const cleaned = [];
  for (const item of rawEntries) {
    if (!isValidEntry(item)) {
      continue;
    }

    const normalized = {
      expression: item.expression.trim(),
      result: item.result.trim(),
    };

    // Skip consecutive duplicate entries
    const previous = cleaned[cleaned.length - 1];
    if (
      previous &&
      previous.expression === normalized.expression &&
      previous.result === normalized.result
    ) {
      continue;
    }

    cleaned.push(normalized);
    if (cleaned.length >= MAX_HISTORY_ENTRIES) {
      break;
    }
  }

  return cleaned;
}

async function copyText(text) {
  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function createHistory({
  listEl,
  emptyEl,
  clearButton,
  countEl,
  onStorageError,
}) {
  let entries = sanitizeEntries(readJSON(HISTORY_STORAGE_KEY, []));

  function persist() {
    if (entries.length === 0) {
      const saved = removeStorage(HISTORY_STORAGE_KEY);
      if (!saved && typeof onStorageError === "function") {
        onStorageError();
      }
      return saved;
    }
    const saved = writeJSON(HISTORY_STORAGE_KEY, entries);
    if (!saved && typeof onStorageError === "function") {
      onStorageError();
    }
    return saved;
  }

  function render() {
    if (!listEl) {
      return;
    }

    listEl.innerHTML = "";
    const isEmpty = entries.length === 0;

    if (emptyEl) {
      emptyEl.classList.toggle("hidden", !isEmpty);
    }

    if (clearButton) {
      clearButton.disabled = isEmpty;
    }

    if (countEl) {
      countEl.textContent = String(entries.length);
      countEl.classList.toggle("hidden", isEmpty);
    }

    entries.forEach((entry, index) => {
      const item = document.createElement("li");
      item.className = "history-item";

      const actionsEl = document.createElement("div");
      actionsEl.className = "history-item-actions";

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "history-item-btn";
      copyBtn.textContent = "Copy";
      copyBtn.setAttribute("aria-label", `Copy result ${entry.result}`);
      copyBtn.addEventListener("click", async () => {
        const copied = await copyText(entry.result);
        if (copied) {
          copyBtn.textContent = "Copied";
          copyBtn.classList.add("copied");
          setTimeout(() => {
            copyBtn.textContent = "Copy";
            copyBtn.classList.remove("copied");
          }, 1200);
        }
      });

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "history-item-btn history-item-remove";
      removeBtn.textContent = "×";
      removeBtn.setAttribute(
        "aria-label",
        `Remove calculation ${entry.expression} ${entry.result}`
      );
      removeBtn.addEventListener("click", () => {
        removeAt(index);
      });

      actionsEl.appendChild(copyBtn);
      actionsEl.appendChild(removeBtn);

      const contentEl = document.createElement("div");
      contentEl.className = "history-item-content";

      const expressionEl = document.createElement("span");
      expressionEl.className = "history-expression";
      expressionEl.textContent = entry.expression;

      const resultEl = document.createElement("span");
      resultEl.className = "history-result";
      resultEl.textContent = entry.result;

      contentEl.appendChild(expressionEl);
      contentEl.appendChild(resultEl);

      item.appendChild(actionsEl);
      item.appendChild(contentEl);
      listEl.appendChild(item);
    });
  }

  function add(expression, result) {
    const candidate = { expression, result };
    if (!isValidEntry(candidate)) {
      return false;
    }

    const normalized = {
      expression: candidate.expression.trim(),
      result: candidate.result.trim(),
    };

    // Prevent consecutive duplicate entries
    const latest = entries[0];
    if (
      latest &&
      latest.expression === normalized.expression &&
      latest.result === normalized.result
    ) {
      return false;
    }

    entries.unshift(normalized);
    if (entries.length > MAX_HISTORY_ENTRIES) {
      entries = entries.slice(0, MAX_HISTORY_ENTRIES);
    }

    persist();
    render();
    return true;
  }

  function removeAt(index) {
    if (index < 0 || index >= entries.length) {
      return;
    }
    entries.splice(index, 1);
    persist();
    render();
  }

  function clear() {
    entries = [];
    if (
      !removeStorage(HISTORY_STORAGE_KEY) &&
      typeof onStorageError === "function"
    ) {
      onStorageError();
    }
    render();
  }

  function getEntries() {
    return entries.map((entry) => ({ ...entry }));
  }

  if (clearButton) {
    clearButton.addEventListener("click", clear);
  }

  return { add, removeAt, clear, render, getEntries };
}
