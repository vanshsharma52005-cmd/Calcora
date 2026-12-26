// =========================================================
// Calcora Mode Switcher
// Keeps the mode radio group state in sync and supports the
// arrow-key navigation expected by the radio group pattern.
// =========================================================

export function bindModeSwitcher(element, onSelect) {
  if (!element) {
    return { render() {}, unbind() {} };
  }

  const buttons = Array.from(
    element.querySelectorAll('button[data-mode][role="radio"]')
  );
  let activeMode = buttons.find(
    (button) => button.getAttribute("aria-checked") === "true"
  )?.dataset.mode;

  function render(nextMode) {
    if (buttons.some((button) => button.dataset.mode === nextMode)) {
      activeMode = nextMode;
    }

    buttons.forEach((button) => {
      const isSelected = button.dataset.mode === activeMode;
      button.classList.toggle("active", isSelected);
      button.setAttribute("aria-checked", String(isSelected));
      button.tabIndex = isSelected ? 0 : -1;
    });
  }

  function select(button, moveFocus = false) {
    if (!buttons.includes(button)) {
      return;
    }

    if (moveFocus) {
      button.focus();
    }
    render(button.dataset.mode);
    if (typeof onSelect === "function") {
      onSelect(button.dataset.mode);
    }
  }

  function handleClick(event) {
    const button = event.target.closest?.('button[data-mode][role="radio"]');
    select(button);
  }

  function handleKeydown(event) {
    const currentButton = event.target.closest?.('button[data-mode][role="radio"]');
    const currentIndex = buttons.indexOf(currentButton);
    if (currentIndex < 0 || buttons.length === 0) {
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      select(currentButton);
      return;
    }

    let nextIndex;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        nextIndex = (currentIndex + 1) % buttons.length;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        nextIndex = (currentIndex - 1 + buttons.length) % buttons.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = buttons.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    select(buttons[nextIndex], true);
  }

  element.addEventListener("click", handleClick);
  element.addEventListener("keydown", handleKeydown);
  render(activeMode);

  return {
    render,
    unbind() {
      element.removeEventListener("click", handleClick);
      element.removeEventListener("keydown", handleKeydown);
    },
  };
}
