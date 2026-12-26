// =========================================================
// Calcora Display UI Module
// Updates only the display DOM elements from a calculator
// state snapshot — contains zero math logic.
// =========================================================

export function createDisplay({ previousEl, currentEl }) {
  function render({ currentOperand, previousExpression, hasError }) {
    if (currentEl) {
      currentEl.textContent = currentOperand;
      currentEl.classList.toggle("error", Boolean(hasError));
    }

    if (previousEl) {
      previousEl.textContent = previousExpression;
    }
  }

  return { render };
}
