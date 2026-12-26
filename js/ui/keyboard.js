// =========================================================
// Calcora Keyboard Input Module
// Maps physical keyboard keys to calculator callbacks while
// ignoring browser shortcuts and editable form controls.
// =========================================================

const OPERATORS = ["+", "-", "*", "/"];
const SCIENTIFIC_KEYS = ["(", ")", "^", "!"];

function isEditableTarget(target) {
  if (!target) {
    return false;
  }

  const tagName = target.tagName ? target.tagName.toUpperCase() : "";
  return (
    tagName === "INPUT" ||
    tagName === "TEXTAREA" ||
    tagName === "SELECT" ||
    Boolean(target.isContentEditable)
  );
}

function isButtonTarget(target) {
  return Boolean(target?.closest?.("button, [role='button']"));
}

export function bindKeyboard({
  onNumber,
  onOperator,
  onScientific,
  onCalculate,
  onDelete,
  onClear,
}) {
  function handleKeydown(event) {
    // Ignore browser shortcuts (Ctrl+R, Cmd+C, Alt+Tab, etc.)
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    // Never hijack typing inside text inputs or editable elements
    if (isEditableTarget(event.target)) {
      return;
    }

    const { key } = event;

    if ((key >= "0" && key <= "9") || key === ".") {
      onNumber(key);
    } else if (OPERATORS.includes(key)) {
      event.preventDefault();
      onOperator(key);
    } else if (SCIENTIFIC_KEYS.includes(key) && typeof onScientific === "function") {
      event.preventDefault();
      onScientific(key);
    } else if (key === "Enter" || key === "=") {
      // Let focused buttons handle Enter through their native click behavior.
      if (key === "Enter" && isButtonTarget(event.target)) {
        return;
      }
      // Prevent Enter from also clicking whichever button currently has focus
      event.preventDefault();
      onCalculate();
    } else if (key === "Backspace") {
      event.preventDefault();
      onDelete();
    } else if (key === "Escape") {
      onClear();
    }
  }

  document.addEventListener("keydown", handleKeydown);

  return function unbindKeyboard() {
    document.removeEventListener("keydown", handleKeydown);
  };
}
