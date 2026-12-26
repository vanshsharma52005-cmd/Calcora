// =========================================================
// Calcora Safe Mathematical Expression Engine
// Uses a custom tokenizer, Shunting-yard parser (RPN),
// and stack evaluator. Zero eval() or Function() usage.
// =========================================================

const FUNCTIONS = new Set(["sin", "cos", "tan", "sqrt", "log", "ln", "abs"]);
const CONSTANTS = {
  pi: Math.PI,
  "π": Math.PI,
  e: Math.E,
};

const OPERATORS = {
  "+": { precedence: 2, associativity: "left", arity: 2 },
  "-": { precedence: 2, associativity: "left", arity: 2 },
  "*": { precedence: 3, associativity: "left", arity: 2 },
  "/": { precedence: 3, associativity: "left", arity: 2 },
  "u+": { precedence: 4, associativity: "right", arity: 1 },
  "u-": { precedence: 4, associativity: "right", arity: 1 },
  "^": { precedence: 5, associativity: "right", arity: 2 },
  "!": { precedence: 6, associativity: "left", arity: 1, postfix: true },
};

const CHAR_NORMALIZATION = {
  "−": "-",
  "×": "*",
  "÷": "/",
  "√": "sqrt",
};

// Formats finite numbers cleanly, using scientific notation for extremes
export function formatNumericResult(value) {
  if (!Number.isFinite(value)) {
    return "";
  }

  // Normalize -0 to 0
  const cleanZero = Object.is(value, -0) || Math.abs(value) < 1e-12 ? 0 : value;
  const abs = Math.abs(cleanZero);

  if (abs !== 0 && (abs >= 1e12 || abs < 1e-9)) {
    return cleanZero.toExponential(8).replace(/\.?0+e/, "e");
  }

  return String(Number(cleanZero.toPrecision(12)));
}

function isDigit(ch) {
  return ch >= "0" && ch <= "9";
}

function isAlpha(ch) {
  return (ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z") || ch === "π";
}

function needsImplicitMultiplication(prevToken, nextToken) {
  if (!prevToken) {
    return false;
  }

  const prevEndsValue =
    prevToken.type === "number" ||
    prevToken.type === "constant" ||
    prevToken.type === "variable" ||
    prevToken.type === "rparen" ||
    (prevToken.type === "operator" && prevToken.value === "!");

  const nextStartsValue =
    nextToken.type === "number" ||
    nextToken.type === "constant" ||
    nextToken.type === "variable" ||
    nextToken.type === "function" ||
    nextToken.type === "lparen";

  return prevEndsValue && nextStartsValue;
}

export function tokenize(rawInput, { allowVariable = false } = {}) {
  if (typeof rawInput !== "string") {
    return { ok: false, error: "Invalid expression" };
  }

  const input = rawInput.trim();
  if (input.length === 0) {
    return { ok: false, error: "Empty expression" };
  }

  const tokens = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    // Skip whitespace
    if (ch === " " || ch === "\t" || ch === "\n") {
      i++;
      continue;
    }

    // 1. Number literal (supports decimals and scientific notation like 1e5, 2.5e-3)
    if (isDigit(ch) || (ch === "." && isDigit(input[i + 1] ?? ""))) {
      let start = i;
      let hasDot = false;

      while (i < input.length && (isDigit(input[i]) || input[i] === ".")) {
        if (input[i] === ".") {
          if (hasDot) {
            return { ok: false, error: "Invalid number format" };
          }
          hasDot = true;
        }
        i++;
      }

      // Optional exponent part (e.g. 1e5 or 1.2e-4)
      if (i < input.length && (input[i] === "e" || input[i] === "E")) {
        const nextChar = input[i + 1] ?? "";
        const afterSign = input[i + 2] ?? "";
        const hasExponentDigits =
          isDigit(nextChar) ||
          ((nextChar === "+" || nextChar === "-") && isDigit(afterSign));

        if (hasExponentDigits) {
          i++; // consume e/E
          if (input[i] === "+" || input[i] === "-") {
            i++;
          }
          while (i < input.length && isDigit(input[i])) {
            i++;
          }
        }
      }

      const numStr = input.slice(start, i);
      const numVal = Number(numStr);
      if (!Number.isFinite(numVal)) {
        return { ok: false, error: "Result out of range" };
      }

      const token = { type: "number", value: numVal };
      if (needsImplicitMultiplication(tokens[tokens.length - 1], token)) {
        tokens.push({ type: "operator", value: "*" });
      }
      tokens.push(token);
      continue;
    }

    // 2. Identifiers (functions & constants) and normalized symbol √
    if (isAlpha(ch) || ch === "√") {
      if (ch === "π" || ch === "√") {
        const token =
          ch === "π"
            ? { type: "constant", value: "π" }
            : { type: "function", value: "sqrt" };
        if (needsImplicitMultiplication(tokens[tokens.length - 1], token)) {
          tokens.push({ type: "operator", value: "*" });
        }
        tokens.push(token);
        i++;
        continue;
      }

      let start = i;
      while (i < input.length && isAlpha(input[i]) && input[i] !== "π") {
        i++;
      }
      const word = input.slice(start, i).toLowerCase();

      if (FUNCTIONS.has(word)) {
        const token = { type: "function", value: word };
        if (needsImplicitMultiplication(tokens[tokens.length - 1], token)) {
          tokens.push({ type: "operator", value: "*" });
        }
        tokens.push(token);
        continue;
      }

      if (allowVariable && word === "x") {
        const token = { type: "variable", value: "x" };
        if (needsImplicitMultiplication(tokens[tokens.length - 1], token)) {
          tokens.push({ type: "operator", value: "*" });
        }
        tokens.push(token);
        continue;
      }

      if (Object.prototype.hasOwnProperty.call(CONSTANTS, word)) {
        const token = { type: "constant", value: word };
        if (needsImplicitMultiplication(tokens[tokens.length - 1], token)) {
          tokens.push({ type: "operator", value: "*" });
        }
        tokens.push(token);
        continue;
      }

      return { ok: false, error: `Unknown symbol "${word}"` };
    }

    // 3. Parentheses
    if (ch === "(") {
      const token = { type: "lparen", value: "(" };
      if (needsImplicitMultiplication(tokens[tokens.length - 1], token)) {
        tokens.push({ type: "operator", value: "*" });
      }
      tokens.push(token);
      i++;
      continue;
    }

    if (ch === ")") {
      tokens.push({ type: "rparen", value: ")" });
      i++;
      continue;
    }

    // 4. Operators (including unicode − × ÷)
    const normalized = CHAR_NORMALIZATION[ch] || ch;
    if (normalized === "+" || normalized === "-") {
      const prev = tokens[tokens.length - 1];
      const isUnary =
        !prev ||
        prev.type === "lparen" ||
        (prev.type === "operator" && !OPERATORS[prev.value].postfix);

      tokens.push({
        type: "operator",
        value: isUnary ? `u${normalized}` : normalized,
      });
      i++;
      continue;
    }

    if (
      normalized === "*" ||
      normalized === "/" ||
      normalized === "^" ||
      normalized === "!"
    ) {
      tokens.push({ type: "operator", value: normalized });
      i++;
      continue;
    }

    return { ok: false, error: `Unexpected character "${ch}"` };
  }

  return { ok: true, tokens };
}

// Shunting-yard algorithm: converts infix tokens to Reverse Polish Notation (RPN)
export function toRPN(tokens) {
  const output = [];
  const opStack = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];

    if (
      token.type === "number" ||
      token.type === "constant" ||
      token.type === "variable"
    ) {
      output.push(token);
      continue;
    }

    if (token.type === "function") {
      const next = tokens[i + 1];
      if (!next || next.type !== "lparen") {
        return { ok: false, error: `Expected "(" after ${token.value}` };
      }
      opStack.push(token);
      continue;
    }

    if (token.type === "lparen") {
      opStack.push(token);
      continue;
    }

    if (token.type === "rparen") {
      const prev = tokens[i - 1];
      if (prev && prev.type === "lparen") {
        return { ok: false, error: "Empty parentheses" };
      }

      let foundLparen = false;
      while (opStack.length > 0) {
        const top = opStack.pop();
        if (top.type === "lparen") {
          foundLparen = true;
          break;
        }
        output.push(top);
      }

      if (!foundLparen) {
        return { ok: false, error: "Mismatched parentheses" };
      }

      if (opStack.length > 0 && opStack[opStack.length - 1].type === "function") {
        output.push(opStack.pop());
      }
      continue;
    }

    if (token.type === "operator") {
      const op1 = OPERATORS[token.value];
      while (opStack.length > 0) {
        const top = opStack[opStack.length - 1];
        if (top.type !== "operator") {
          break;
        }
        const op2 = OPERATORS[top.value];
        const shouldPop =
          (op1.associativity === "left" && op1.precedence <= op2.precedence) ||
          (op1.associativity === "right" && op1.precedence < op2.precedence);
        if (!shouldPop) {
          break;
        }
        output.push(opStack.pop());
      }
      opStack.push(token);
    }
  }

  while (opStack.length > 0) {
    const top = opStack.pop();
    if (top.type === "lparen" || top.type === "rparen") {
      return { ok: false, error: "Mismatched parentheses" };
    }
    output.push(top);
  }

  return { ok: true, rpn: output };
}

function factorial(n) {
  if (!Number.isInteger(n) || n < 0) {
    return { ok: false, error: "Factorial requires non-negative integer" };
  }
  if (n > 170) {
    return { ok: false, error: "Result out of range" };
  }
  let acc = 1;
  for (let i = 2; i <= n; i++) {
    acc *= i;
  }
  return { ok: true, value: acc };
}

function applyFunction(name, arg, angleMode) {
  const toRadians = (val) => (angleMode === "DEG" ? (val * Math.PI) / 180 : val);

  switch (name) {
    case "sin":
      return { ok: true, value: Math.sin(toRadians(arg)) };
    case "cos":
      return { ok: true, value: Math.cos(toRadians(arg)) };
    case "tan": {
      if (angleMode === "DEG") {
        const mod = ((arg % 180) + 180) % 180;
        if (Math.abs(mod - 90) < 1e-12) {
          return { ok: false, error: "Undefined (tan)" };
        }
      } else {
        const halfPiRatio = Math.abs(arg / (Math.PI / 2));
        if (
          Math.abs(halfPiRatio - Math.round(halfPiRatio)) < 1e-12 &&
          Math.round(halfPiRatio) % 2 === 1
        ) {
          return { ok: false, error: "Undefined (tan)" };
        }
      }
      return { ok: true, value: Math.tan(toRadians(arg)) };
    }
    case "sqrt":
      if (arg < 0) {
        return { ok: false, error: "Invalid input (√ of negative)" };
      }
      return { ok: true, value: Math.sqrt(arg) };
    case "log":
      if (arg <= 0) {
        return { ok: false, error: "Invalid input (log ≤ 0)" };
      }
      return { ok: true, value: Math.log10(arg) };
    case "ln":
      if (arg <= 0) {
        return { ok: false, error: "Invalid input (ln ≤ 0)" };
      }
      return { ok: true, value: Math.log(arg) };
    case "abs":
      return { ok: true, value: Math.abs(arg) };
    default:
      return { ok: false, error: `Unknown function "${name}"` };
  }
}

export function evaluateRPN(rpn, { angleMode = "DEG", variables = {} } = {}) {
  const stack = [];

  for (const token of rpn) {
    if (token.type === "number") {
      stack.push(token.value);
      continue;
    }

    if (token.type === "constant") {
      stack.push(CONSTANTS[token.value]);
      continue;
    }

    if (token.type === "variable") {
      const val = variables[token.value];
      if (typeof val !== "number" || !Number.isFinite(val)) {
        return { ok: false, error: `Missing value for "${token.value}"` };
      }
      stack.push(val);
      continue;
    }

    if (token.type === "function") {
      if (stack.length < 1) {
        return { ok: false, error: "Invalid expression" };
      }
      const arg = stack.pop();
      const fnRes = applyFunction(token.value, arg, angleMode);
      if (!fnRes.ok) {
        return fnRes;
      }
      if (!Number.isFinite(fnRes.value)) {
        return { ok: false, error: "Result out of range" };
      }
      stack.push(fnRes.value);
      continue;
    }

    if (token.type === "operator") {
      const spec = OPERATORS[token.value];
      if (stack.length < spec.arity) {
        return { ok: false, error: "Invalid expression" };
      }

      if (spec.arity === 1) {
        const operand = stack.pop();
        if (token.value === "u-") {
          stack.push(-operand);
        } else if (token.value === "u+") {
          stack.push(+operand);
        } else if (token.value === "!") {
          const factRes = factorial(operand);
          if (!factRes.ok) {
            return factRes;
          }
          stack.push(factRes.value);
        }
        continue;
      }

      const right = stack.pop();
      const left = stack.pop();
      let value;

      switch (token.value) {
        case "+":
          value = left + right;
          break;
        case "-":
          value = left - right;
          break;
        case "*":
          value = left * right;
          break;
        case "/":
          if (right === 0) {
            return { ok: false, error: "Cannot divide by 0" };
          }
          value = left / right;
          break;
        case "^":
          value = Math.pow(left, right);
          if (Number.isNaN(value)) {
            return { ok: false, error: "Invalid power operation" };
          }
          break;
        default:
          return { ok: false, error: "Invalid operator" };
      }

      if (!Number.isFinite(value)) {
        return { ok: false, error: "Result out of range" };
      }

      stack.push(value);
    }
  }

  if (stack.length !== 1 || !Number.isFinite(stack[0])) {
    return { ok: false, error: "Invalid expression" };
  }

  const finalValue = stack[0];
  return {
    ok: true,
    value: finalValue,
    formatted: formatNumericResult(finalValue),
  };
}

export function compileExpression(rawInput, { allowVariable = true } = {}) {
  const tokRes = tokenize(rawInput, { allowVariable });
  if (!tokRes.ok) {
    return tokRes;
  }

  const rpnRes = toRPN(tokRes.tokens);
  if (!rpnRes.ok) {
    return rpnRes;
  }

  // Validate structural integrity once at compile time using a sample value
  const check = evaluateRPN(rpnRes.rpn, {
    angleMode: "RAD",
    variables: allowVariable ? { x: 1 } : {},
  });
  if (
    !check.ok &&
    (check.error === "Invalid expression" ||
      check.error === "Invalid operator" ||
      check.error.startsWith("Missing value"))
  ) {
    return check;
  }

  return {
    ok: true,
    evaluate(xValue, { angleMode = "RAD" } = {}) {
      return evaluateRPN(rpnRes.rpn, {
        angleMode,
        variables: allowVariable ? { x: xValue } : {},
      });
    },
  };
}

export function evaluateExpression(
  rawInput,
  { angleMode = "DEG", variables = {}, allowVariable = false } = {}
) {
  const tokRes = tokenize(rawInput, { allowVariable });
  if (!tokRes.ok) {
    return tokRes;
  }

  const rpnRes = toRPN(tokRes.tokens);
  if (!rpnRes.ok) {
    return rpnRes;
  }

  return evaluateRPN(rpnRes.rpn, { angleMode, variables });
}
