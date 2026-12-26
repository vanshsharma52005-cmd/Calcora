// =========================================================
// Calcora Core Calculator Engine (Pure JavaScript Logic)
// Refactored directly from the verified script.js engine.
// Contains ZERO DOM code so it can be reused and tested easily.
// =========================================================

export const OPERATOR_SYMBOLS = {
  "+": "+",
  "-": "−",
  "*": "×",
  "/": "÷",
};

const VALID_OPERATORS = Object.keys(OPERATOR_SYMBOLS);

function isValidOperator(operator) {
  return VALID_OPERATORS.includes(operator);
}

// Rounds off tiny IEEE-754 floating-point noise (e.g. 0.1 + 0.2 -> 0.3)
function formatResult(value) {
  return String(Number(value.toPrecision(12)));
}

export function createCalculator({ onCalculate } = {}) {
  let currentOperand = "0";
  let previousOperand = "";
  let selectedOperator = null;
  let waitingForNewNumber = false;
  let hasError = false;
  let completedExpression = "";

  // Returns a safe read-only snapshot for the UI layer
  function getSnapshot() {
    let previousExpression = "";

    if (hasError || completedExpression !== "") {
      previousExpression = completedExpression;
    } else if (selectedOperator !== null && previousOperand !== "") {
      previousExpression = `${previousOperand} ${OPERATOR_SYMBOLS[selectedOperator]}`;
    }

    return {
      currentOperand,
      previousExpression,
      hasError,
    };
  }

  // Resets everything back to the starting state (AC)
  function clear() {
    currentOperand = "0";
    previousOperand = "";
    selectedOperator = null;
    waitingForNewNumber = false;
    hasError = false;
    completedExpression = "";
    return getSnapshot();
  }

  // Removes the last typed character (DEL)
  function deleteLast() {
    if (hasError) {
      return clear();
    }

    if (waitingForNewNumber) {
      // If a calculation just finished, clear it; after an operator, ignore DEL
      if (selectedOperator === null) {
        return clear();
      }
      return getSnapshot();
    }

    currentOperand =
      currentOperand.length <= 1 ? "0" : currentOperand.slice(0, -1);
    return getSnapshot();
  }

  // Adds a digit (0-9) or decimal point (.) to the current number
  function appendNumber(value) {
    const token = String(value);

    // Ignore unexpected inputs safely
    if (!/^[0-9.]$/.test(token)) {
      return getSnapshot();
    }

    // Start fresh if the screen showed an error
    if (hasError) {
      clear();
    }

    // Replace the displayed number when starting a new operand
    if (waitingForNewNumber) {
      currentOperand = token === "." ? "0." : token;
      waitingForNewNumber = false;
      completedExpression = "";
      return getSnapshot();
    }

    // Prevent typing more than one decimal point (e.g. 1.2.3)
    if (token === "." && currentOperand.includes(".")) {
      return getSnapshot();
    }

    // Replace the starting "0" when typing a digit (but keep "0.")
    if (currentOperand === "0" && token !== ".") {
      currentOperand = token;
    } else {
      currentOperand += token;
    }

    return getSnapshot();
  }

  // Stores the chosen operator (+, -, *, /) and supports chaining
  function chooseOperator(operator) {
    if (!isValidOperator(operator)) {
      return getSnapshot();
    }

    if (hasError) {
      return clear();
    }

    // Switch operator if pressed again before typing the next number
    if (selectedOperator !== null && waitingForNewNumber) {
      selectedOperator = operator;
      completedExpression = "";
      return getSnapshot();
    }

    // Compute any pending operation first (allows chaining like 5 + 3 × 2)
    if (selectedOperator !== null) {
      calculate();
      if (hasError) {
        return getSnapshot();
      }
    }

    previousOperand = currentOperand;
    selectedOperator = operator;
    waitingForNewNumber = true;
    completedExpression = "";
    return getSnapshot();
  }

  // Performs the calculation with division-by-zero and finite-number checks
  function calculate() {
    if (
      hasError ||
      selectedOperator === null ||
      previousOperand === "" ||
      waitingForNewNumber
    ) {
      return getSnapshot();
    }

    const firstNumber = Number(previousOperand);
    const secondNumber = Number(currentOperand);
    const symbol = OPERATOR_SYMBOLS[selectedOperator];

    if (Number.isNaN(firstNumber) || Number.isNaN(secondNumber)) {
      return getSnapshot();
    }

    const expression = `${previousOperand} ${symbol} ${currentOperand} =`;

    // Handle division by zero before running the division
    if (selectedOperator === "/" && secondNumber === 0) {
      completedExpression = expression;
      currentOperand = "Cannot divide by 0";
      previousOperand = "";
      selectedOperator = null;
      waitingForNewNumber = false;
      hasError = true;
      return getSnapshot();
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
        return getSnapshot();
    }

    if (!Number.isFinite(result)) {
      completedExpression = expression;
      currentOperand = "Result out of range";
      previousOperand = "";
      selectedOperator = null;
      waitingForNewNumber = false;
      hasError = true;
      return getSnapshot();
    }

    const formattedResult = formatResult(result);

    completedExpression = expression;
    currentOperand = formattedResult;
    previousOperand = "";
    selectedOperator = null;
    waitingForNewNumber = true;
    hasError = false;

    if (typeof onCalculate === "function") {
      onCalculate({ expression, result: formattedResult });
    }

    return getSnapshot();
  }

  // Loads an external value (such as recalled memory) into the display
  function setCurrentValue(rawValue) {
    const num = Number(rawValue);
    if (!Number.isFinite(num)) {
      return getSnapshot();
    }

    if (hasError) {
      clear();
    }

    currentOperand = String(rawValue);
    hasError = false;

    if (selectedOperator === null) {
      completedExpression = "";
      waitingForNewNumber = true;
    } else {
      waitingForNewNumber = false;
    }

    return getSnapshot();
  }

  return {
    getSnapshot,
    clear,
    deleteLast,
    appendNumber,
    chooseOperator,
    calculate,
    setCurrentValue,
  };
}
