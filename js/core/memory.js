// =========================================================
// Calcora Core Memory Module (Pure JavaScript Logic)
// Handles MC, MR, M+, M-, and MS with decimal & negative
// number support and safe localStorage persistence.
// =========================================================

import { readJSON, removeStorage, writeJSON } from "./storage.js";

export const MEMORY_STORAGE_KEY = "calcx_memory_v1";

function normalizeNumber(value) {
  return Number(value.toPrecision(12));
}

function parseDisplayNumber(rawValue) {
  if (rawValue === null || rawValue === undefined) {
    return null;
  }
  const text = String(rawValue).trim();
  if (text === "") {
    return null;
  }
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : null;
}

function loadSavedMemory() {
  const saved = readJSON(MEMORY_STORAGE_KEY, null);
  if (
    saved &&
    typeof saved === "object" &&
    typeof saved.value === "number" &&
    Number.isFinite(saved.value)
  ) {
    return normalizeNumber(saved.value);
  }
  return null;
}

export function createMemory() {
  let memoryValue = loadSavedMemory();

  function persist() {
    if (memoryValue === null) {
      return removeStorage(MEMORY_STORAGE_KEY);
    }
    return writeJSON(MEMORY_STORAGE_KEY, { value: memoryValue });
  }

  function getSnapshot() {
    const hasMemory = memoryValue !== null;
    return {
      value: memoryValue,
      formatted: hasMemory ? String(memoryValue) : "",
      hasMemory,
    };
  }

  // MC – Clear stored memory
  function clear() {
    const hadMemory = memoryValue !== null;
    memoryValue = null;
    const storageOk = persist();
    return { ...getSnapshot(), ok: true, hadMemory, storageOk };
  }

  // MR – Recall stored memory
  function recall() {
    if (memoryValue === null) {
      return { ...getSnapshot(), ok: false };
    }
    return { ...getSnapshot(), ok: true };
  }

  // MS – Store current displayed number in memory
  function store(rawValue) {
    const num = parseDisplayNumber(rawValue);
    if (num === null) {
      return { ...getSnapshot(), ok: false };
    }
    memoryValue = normalizeNumber(num);
    const storageOk = persist();
    return { ...getSnapshot(), ok: true, storageOk };
  }

  // M+ – Add current displayed number to stored memory
  function add(rawValue) {
    const num = parseDisplayNumber(rawValue);
    if (num === null) {
      return { ...getSnapshot(), ok: false };
    }
    const base = memoryValue === null ? 0 : memoryValue;
    const sum = base + num;
    if (!Number.isFinite(sum)) {
      return { ...getSnapshot(), ok: false };
    }
    memoryValue = normalizeNumber(sum);
    const storageOk = persist();
    return { ...getSnapshot(), ok: true, storageOk };
  }

  // M− – Subtract current displayed number from stored memory
  function subtract(rawValue) {
    const num = parseDisplayNumber(rawValue);
    if (num === null) {
      return { ...getSnapshot(), ok: false };
    }
    const base = memoryValue === null ? 0 : memoryValue;
    const diff = base - num;
    if (!Number.isFinite(diff)) {
      return { ...getSnapshot(), ok: false };
    }
    memoryValue = normalizeNumber(diff);
    const storageOk = persist();
    return { ...getSnapshot(), ok: true, storageOk };
  }

  return {
    getSnapshot,
    clear,
    recall,
    store,
    add,
    subtract,
  };
}
