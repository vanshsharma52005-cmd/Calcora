// =========================================
// 1. Select HTML Elements
// We grab references to the parts of the page
// that JavaScript needs to read or update.
// =========================================
const previousOperandDisplay = document.getElementById("previous-operand");
const currentOperandDisplay = document.getElementById("current-operand");
const buttonsContainer = document.querySelector(".buttons");
const historyList = document.getElementById("history-list");
const historyEmptyMessage = document.getElementById("history-empty");
const clearHistoryButton = document.getElementById("clear-history");

// =========================================
// 2. Calculator State
// These variables remember what the user is
// currently typing and calculating.
// =========================================
let currentOperand = "0";
let previousOperand = "";
let selectedOperator = null;
let waitingForNewNumber = false;
let hasError = false;
let calculationHistory = [];

// Maps internal JS operators to friendly symbols for the display
const operatorSymbols = {
  "+": "+",
  "-": "−",
  "*": "×",
  "/": "÷",
};

// =========================================
// 3. Helper Function: Update the Screen
// Keeps the HTML display in sync with state.
// =========================================
function updateDisplay() {
  currentOperandDisplay.textContent = currentOperand;
  currentOperandDisplay.classList.toggle("error", hasError);

  if (hasError) {
    // Leave the previous expression visible so the user sees what caused the error
    return;
  }

  if (selectedOperator !== null && previousOperand !== "") {
    const symbol = operatorSymbols[selectedOperator];
    previousOperandDisplay.textContent = `${previousOperand} ${symbol}`;
  } else {
    previousOperandDisplay.textContent = "";
  }
}

// =========================================
// 4. Core Calculator Actions
// Each function handles one clear job.
// =========================================

// Resets everything back to the starting state (AC button)
function clearAll() {
  currentOperand = "0";
  previousOperand = "";
  selectedOperator = null;
  waitingForNewNumber = false;
  hasError = false;
  updateDisplay();
}

// Removes the last typed character (DEL button)
function deleteLast() {
  if (hasError) {
    clearAll();
    return;
  }

  if (waitingForNewNumber) {
    // If a calculation just finished, clear it; after an operator, ignore DEL
    if (selectedOperator === null) {
      clearAll();
    }
    return;
  }

  if (currentOperand.length <= 1) {
    currentOperand = "0";
  } else {
    currentOperand = currentOperand.slice(0, -1);
  }

  updateDisplay();
}

// Adds a digit or decimal point to the current number
function appendNumber(value) {
  // Start fresh if the screen showed an error
  if (hasError) {
    currentOperand = "0";
    previousOperand = "";
    selectedOperator = null;
    waitingForNewNumber = false;
    hasError = false;
  }

  // Replace the displayed number when starting a new operand
  if (waitingForNewNumber) {
    currentOperand = value === "." ? "0." : value;
    waitingForNewNumber = false;
    updateDisplay();
    return;
  }

  // Prevent typing more than one decimal point (e.g. 1.2.3)
  if (value === "." && currentOperand.includes(".")) {
    return;
  }

  // Replace the starting "0" when typing a digit (but keep "0.")
  if (currentOperand === "0" && value !== ".") {
    currentOperand = value;
  } else {
    currentOperand += value;
  }

  updateDisplay();
}

// Stores the chosen math operator (+, -, *, /)
function chooseOperator(operator) {
  if (hasError) {
    clearAll();
    return;
  }

  // If the user presses a different operator before typing the next number,
  // simply switch the operator instead of resetting the first number
  if (selectedOperator !== null && waitingForNewNumber) {
    selectedOperator = operator;
    updateDisplay();
    return;
  }

  // If an earlier operation is still pending, compute it first
  // (allows chaining like 5 + 3 × 2)
  if (selectedOperator !== null) {
    calculate();
    if (hasError) {
      return;
    }
  }

  // Save the current number as the first operand
  previousOperand = currentOperand;
  selectedOperator = operator;
  waitingForNewNumber = true;
  updateDisplay();
}

// Performs the calculation and checks for division by zero
function calculate() {
  if (
    hasError ||
    selectedOperator === null ||
    previousOperand === "" ||
    waitingForNewNumber
  ) {
    return;
  }

  const firstNumber = Number(previousOperand);
  const secondNumber = Number(currentOperand);
  const symbol = operatorSymbols[selectedOperator];

  if (Number.isNaN(firstNumber) || Number.isNaN(secondNumber)) {
    return;
  }

  // Handle division by zero before running the division
  if (selectedOperator === "/" && secondNumber === 0) {
    previousOperandDisplay.textContent = `${previousOperand} ${symbol} ${currentOperand} =`;
    currentOperand = "Cannot divide by 0";
    previousOperand = "";
    selectedOperator = null;
    waitingForNewNumber = false;
    hasError = true;
    updateDisplay();
    return;
  }

  let result;

  switch (selectedOperator) {
    case "+":
      result = firstNumber + secondNumber;
      break;
    case "-":
      result = firstNumber - secondNumber;
      break;
    case "*":
      result = firstNumber * secondNumber;
      break;
    case "/":
      result = firstNumber / secondNumber;
      break;
    default:
      return;
  }

  // Round off tiny JavaScript floating-point noise (e.g. 0.1 + 0.2 -> 0.3)
  const cleanResult = Number(result.toPrecision(12));
  const expression = `${previousOperand} ${symbol} ${currentOperand} =`;
  const formattedResult = String(cleanResult);

  previousOperandDisplay.textContent = expression;
  currentOperand = formattedResult;
  previousOperand = "";
  selectedOperator = null;
  waitingForNewNumber = true;
  currentOperandDisplay.textContent = currentOperand;
  currentOperandDisplay.classList.remove("error");

  // Save the completed calculation to history
  addToHistory(expression, formattedResult);
}

// =========================================
// 5. Calculation History Functions
// Stores and renders completed calculations.
// =========================================

// Adds a new entry at the top of the history list
function addToHistory(expression, result) {
  calculationHistory.unshift({ expression, result });
  renderHistory();
}

// Clears all saved history items
function clearHistory() {
  calculationHistory = [];
  renderHistory();
}

// Rebuilds the visible history list in the HTML
function renderHistory() {
  historyList.innerHTML = "";
  const isEmpty = calculationHistory.length === 0;

  historyEmptyMessage.classList.toggle("hidden", !isEmpty);
  clearHistoryButton.disabled = isEmpty;

  calculationHistory.forEach((entry) => {
    const item = document.createElement("li");
    item.className = "history-item";

    const expressionEl = document.createElement("span");
    expressionEl.className = "history-expression";
    expressionEl.textContent = entry.expression;

    const resultEl = document.createElement("span");
    resultEl.className = "history-result";
    resultEl.textContent = entry.result;

    item.appendChild(expressionEl);
    item.appendChild(resultEl);
    historyList.appendChild(item);
  });
}

// =========================================
// 6. Connect Button Clicks to Functions
// Instead of adding a separate listener to every
// button, we listen on the parent .buttons box.
// This pattern is called "event delegation".
// =========================================
buttonsContainer.addEventListener("click", (event) => {
  const button = event.target.closest("button");

  // Ignore clicks on empty gaps between buttons
  if (!button) {
    return;
  }

  // Check which data-* attribute the clicked button has
  if (button.dataset.number !== undefined) {
    appendNumber(button.dataset.number);
  } else if (button.dataset.operator !== undefined) {
    chooseOperator(button.dataset.operator);
  } else if (button.dataset.action === "clear") {
    clearAll();
  } else if (button.dataset.action === "delete") {
    deleteLast();
  } else if (button.dataset.action === "equals") {
    calculate();
  }
});

// Clear History button click handler
clearHistoryButton.addEventListener("click", clearHistory);

// =========================================
// 7. Keyboard Support
// Maps physical keyboard keys to the same
// calculator functions used by button clicks.
// =========================================
document.addEventListener("keydown", (event) => {
  // Ignore browser shortcuts like Ctrl+R, Cmd+C, or Alt+Tab
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return;
  }

  const key = event.key;

  if ((key >= "0" && key <= "9") || key === ".") {
    appendNumber(key);
  } else if (key === "+" || key === "-" || key === "*" || key === "/") {
    event.preventDefault();
    chooseOperator(key);
  } else if (key === "Enter" || key === "=") {
    // Prevent Enter from also clicking whichever button currently has focus
    event.preventDefault();
    calculate();
  } else if (key === "Backspace") {
    event.preventDefault();
    deleteLast();
  } else if (key === "Escape") {
    clearAll();
  }
});

// Show the initial "0" and empty history state on page load
updateDisplay();
renderHistory();
