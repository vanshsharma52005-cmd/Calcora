// =========================================================
// Calcora Unit Converter UI Module
// Manages category/unit selectors, live conversion updates,
// swap/clear/copy actions, and validation feedback.
// =========================================================

import { CONVERTER_CATEGORIES, convertValue } from "../core/converter.js";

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

export function createConverterUI({
  categorySelect,
  fromSelect,
  toSelect,
  inputEl,
  outputEl,
  summaryEl,
  noteEl,
  swapButton,
  clearButton,
  copyButton,
}) {
  let lastValidResult = "";

  function populateCategories() {
    if (!categorySelect) {
      return;
    }
    categorySelect.innerHTML = "";
    Object.entries(CONVERTER_CATEGORIES).forEach(([key, spec]) => {
      const option = document.createElement("option");
      option.value = key;
      option.textContent = spec.label;
      categorySelect.appendChild(option);
    });
  }

  function populateUnits(categoryKey) {
    const category = CONVERTER_CATEGORIES[categoryKey];
    if (!category || !fromSelect || !toSelect) {
      return;
    }

    [fromSelect, toSelect].forEach((select) => {
      select.innerHTML = "";
      Object.entries(category.units).forEach(([unitKey, unitSpec]) => {
        const option = document.createElement("option");
        option.value = unitKey;
        option.textContent = `${unitSpec.label} (${unitSpec.symbol})`;
        select.appendChild(option);
      });
    });

    fromSelect.value = category.defaultFrom;
    toSelect.value = category.defaultTo;

    if (noteEl) {
      if (category.note) {
        noteEl.textContent = category.note;
        noteEl.classList.remove("hidden");
      } else {
        noteEl.textContent = "";
        noteEl.classList.add("hidden");
      }
    }
  }

  function updateConversion() {
    if (!categorySelect || !fromSelect || !toSelect || !inputEl) {
      return;
    }

    const res = convertValue({
      categoryKey: categorySelect.value,
      fromUnit: fromSelect.value,
      toUnit: toSelect.value,
      rawInput: inputEl.value,
    });

    if (!res.ok) {
      lastValidResult = "";
      if (outputEl) {
        outputEl.textContent = res.error;
        outputEl.classList.add("error");
      }
      if (summaryEl) {
        summaryEl.textContent = "Check your input and try again";
      }
      if (copyButton) {
        copyButton.disabled = true;
      }
      return;
    }

    lastValidResult = res.empty ? "" : res.formatted;

    if (outputEl) {
      outputEl.textContent = res.formatted;
      outputEl.classList.remove("error");
    }
    if (summaryEl) {
      summaryEl.textContent = res.summary;
    }
    if (copyButton) {
      copyButton.disabled = res.empty;
    }
  }

  function swapUnits() {
    if (!fromSelect || !toSelect) {
      return;
    }
    const previousFrom = fromSelect.value;
    fromSelect.value = toSelect.value;
    toSelect.value = previousFrom;
    updateConversion();
  }

  function clearInput() {
    if (!inputEl) {
      return;
    }
    inputEl.value = "";
    updateConversion();
    if (typeof inputEl.focus === "function") {
      inputEl.focus();
    }
  }

  function init() {
    populateCategories();
    if (categorySelect) {
      populateUnits(categorySelect.value || "length");
      categorySelect.addEventListener("change", () => {
        populateUnits(categorySelect.value);
        updateConversion();
      });
    }

    if (fromSelect) {
      fromSelect.addEventListener("change", updateConversion);
    }
    if (toSelect) {
      toSelect.addEventListener("change", updateConversion);
    }
    if (inputEl) {
      inputEl.addEventListener("input", updateConversion);
    }
    if (swapButton) {
      swapButton.addEventListener("click", swapUnits);
    }
    if (clearButton) {
      clearButton.addEventListener("click", clearInput);
    }
    if (copyButton) {
      copyButton.addEventListener("click", async () => {
        if (!lastValidResult) {
          return;
        }
        const copied = await copyText(lastValidResult);
        if (copied) {
          copyButton.textContent = "Copied";
          copyButton.classList.add("copied");
          setTimeout(() => {
            copyButton.textContent = "Copy";
            copyButton.classList.remove("copied");
          }, 1200);
        }
      });
    }

    updateConversion();
  }

  return { init, updateConversion, swapUnits, clearInput };
}
