// =========================================================
// Calcora Scientific Calculator State Engine (Pure Logic)
// Builds expression strings safely and evaluates them via
// js/core/expression.js without touching the DOM.
// =========================================================

import { evaluateExpression } from "./expression.js";

const FUNCTION_PREFIXES = ["sqrt(", "sin(", "cos(", "tan(", "log(", "ln("];
const BINARY_OPERATORS = ["+", "-", "*", "/", "^"];

function prettifyExpression(expr) {
  return expr
    .replace(/sqrt\(/g, "√(")
    .replace(/\*/g, " × ")
    .replace(/\//g, " ÷ ")
    .replace(/\+/g, " + ")
    .replace(/([0-9)πe!])-/g, "$1 − ")
    .replace(/\s+/g, " ")
    .trim();
}

export function createScientificCalculator({ onCalculate } = {}) {
  let expression = "";
  let currentOperand = "0";
  let completedExpression = "";
  let angleMode = "DEG";
  let hasError = false;
  let justCalculated = false;

  function getSnapshot() {
    let previousExpression = "";

    if (hasError || completedExpression !== "") {
      previousExpression = completedExpression;
    } else if (expression !== "") {
      previousExpression = angleMode;
    }

    return {
      currentOperand,
      previousExpression,
      hasError,
      angleMode,
    };
  }

  function clear() {
    expression = "";
    currentOperand = "0";
    completedExpression = "";
    hasError = false;
    justCalculated = false;
    return getSnapshot();
  }

  function toggleAngleMode() {
    angleMode = angleMode === "DEG" ? "RAD" : "DEG";
    return getSnapshot();
  }

  function deleteLast() {
    if (hasError || justCalculated) {
      return clear();
    }

    if (expression === "") {
      currentOperand = "0";
      return getSnapshot();
    }

    const matchedPrefix = FUNCTION_PREFIXES.find((fn) =>
      expression.endsWith(fn)
    );
    if (matchedPrefix) {
      expression = expression.slice(0, -matchedPrefix.length);
    } else {
      expression = expression.slice(0, -1);
    }

    currentOperand = expression === "" ? "0" : expression;
    return getSnapshot();
  }

  function appendNumber(value) {
    const token = String(value);
    if (!/^[0-9.]$/.test(token)) {
      return getSnapshot();
    }

    if (hasError || justCalculated) {
      clear();
    }

    // Prevent multiple decimals within the active number segment
    if (token === ".") {
      const lastSegment = expression.split(/[^0-9.]/).pop() || "";
      if (lastSegment.includes(".")) {
        return getSnapshot();
      }
      if (lastSegment === "") {
        expression += "0.";
        currentOperand = expression;
        return getSnapshot();
      }
    }

    if (expression === "0" && token !== ".") {
      expression = token;
    } else {
      expression += token;
    }

    currentOperand = expression;
    return getSnapshot();
  }

  function appendOperator(operator) {
    const op = operator;
    if (!BINARY_OPERATORS.includes(op)) {
      return getSnapshot();
    }

    if (hasError) {
      return clear();
    }

    if (justCalculated) {
      expression = currentOperand;
      completedExpression = "";
      justCalculated = false;
    }

    if (expression === "") {
      // Allow starting with unary minus
      if (op === "-") {
        expression = "-";
        currentOperand = expression;
      } else {
        expression = `0${op}`;
        currentOperand = expression;
      }
      return getSnapshot();
    }

    // Replace trailing binary operator if another operator is pressed
    const lastChar = expression[expression.length - 1];
    if (BINARY_OPERATORS.includes(lastChar)) {
      if (expression.length === 1 && lastChar === "-" && op !== "-") {
        return getSnapshot();
      }
      expression = expression.slice(0, -1) + op;
    } else {
      expression += op;
    }

    currentOperand = expression;
    return getSnapshot();
  }

  function appendScientific(token) {
    if (hasError) {
      clear();
    }

    // Postfix tokens (^2, !) continue from the previous result if justCalculated
    if (token === "^2" || token === "!") {
      if (justCalculated) {
        expression = currentOperand;
        completedExpression = "";
        justCalculated = false;
      }
      if (expression === "") {
        expression = `0${token}`;
      } else {
        expression += token;
      }
      currentOperand = expression;
      return getSnapshot();
    }

    // Starting a new function/constant/paren after = starts a fresh expression
    if (justCalculated) {
      clear();
    }

    if (token === "sqrt(" || FUNCTION_PREFIXES.includes(token)) {
      expression += token;
    } else if (
      token === "(" ||
      token === ")" ||
      token === "π" ||
      token === "e"
    ) {
      expression += token;
    } else {
      return getSnapshot();
    }

    currentOperand = expression === "" ? "0" : expression;
    return getSnapshot();
  }

  function calculate() {
    if (hasError) {
      return getSnapshot();
    }

    const target = expression === "" ? currentOperand : expression;
    if (target === "" || (justCalculated && completedExpression !== "")) {
      return getSnapshot();
    }

    const pretty = prettifyExpression(target);
    const evalResult = evaluateExpression(target, { angleMode });

    if (!evalResult.ok) {
      completedExpression = `${pretty} =`;
      currentOperand = evalResult.error;
      expression = "";
      hasError = true;
      justCalculated = false;
      return getSnapshot();
    }

    const fullExpression = `${pretty} =`;
    completedExpression = fullExpression;
    currentOperand = evalResult.formatted;
    expression = "";
    hasError = false;
    justCalculated = true;

    if (typeof onCalculate === "function") {
      onCalculate({ expression: fullExpression, result: evalResult.formatted });
    }

    return getSnapshot();
  }

  function setCurrentValue(rawValue) {
    const num = Number(rawValue);
    if (!Number.isFinite(num)) {
      return getSnapshot();
    }

    if (hasError || justCalculated) {
      clear();
    }

    const text = String(rawValue);
    expression += text;
    currentOperand = expression;
    return getSnapshot();
  }

  return {
    getSnapshot,
    clear,
    toggleAngleMode,
    deleteLast,
    appendNumber,
    appendOperator,
    appendScientific,
    calculate,
    setCurrentValue,
  };
}
