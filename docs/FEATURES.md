# Calcora Features

This page describes what the current application implements and notes the boundaries verified in its source and tests.

## Standard Calculator

Use the Standard mode for addition, subtraction, multiplication, division, and decimal numbers. The keypad includes all-clear (`AC`), delete (`DEL`), and equals. Basic operations can be chained. A division by zero displays an error and is not added to History.

Keyboard shortcuts include digits and `.`, `+`, `-`, `*`, `/`, Enter or `=`, Backspace, and Escape. Keyboard handling ignores editable fields and common modifier shortcuts.

The four-mode radio group supports arrow-key navigation, Home, End, and Enter. Space uses the native button activation behavior. Focus, selected radio state, visible panel, and saved mode are synchronized.

## Scientific Calculator

Scientific mode adds parentheses, powers, factorial, square root, trigonometric functions, logarithms, constants, and angle mode selection. Its keypad provides `sin`, `cos`, `tan`, `sqrt`, `log` (base 10), and `ln` (natural logarithm). Constants include π and e. Trigonometric functions can use degrees or radians.

The expression engine handles precedence and rejects invalid syntax, division by zero, invalid logarithm/square-root domains, undefined tangent cases, non-integer or negative factorial input, and out-of-range results. It parses a defined mathematical grammar; entered text is not run as JavaScript.

## Unit Converter

The converter supports:

| Category | Examples of supported units |
| --- | --- |
| Length | millimeters, centimeters, meters, kilometers, inches, feet, yards, miles |
| Weight / Mass | milligrams, grams, kilograms, metric tons, ounces, pounds |
| Temperature | Celsius, Fahrenheit, Kelvin |
| Area | square meters, square kilometers, square feet, square yards, acres, hectares |
| Volume | milliliters, liters, cubic meters, US gallons, US cups |
| Speed | meters per second, kilometers per hour, miles per hour, knots |
| Time | milliseconds, seconds, minutes, hours, days, weeks |
| Data Storage | bits, bytes, KB, MB, GB, TB using decimal base 10 |

Conversions update from the entered numeric value. The interface can swap units, clear the input, and copy a valid result when clipboard access is available. It accepts finite decimal and scientific-notation numbers; it does not parse a math expression in the input.

## Graph Plotter

Enter an expression using `x` to plot it. Six quick presets are provided: `x^2`, `sin(x)`, `cos(x)`, `1/x`, `sqrt(x)`, and `abs(x)`. You can toggle a curve's visibility, remove it, switch degree/radian mode, zoom in/out, reset the viewport, drag to pan, and inspect coordinates with the pointer. The focusable graph canvas also supports Arrow keys to pan and Shift+Arrow keys to move the coordinate inspection crosshair. Keyboard instructions are connected to the canvas with `aria-describedby`; coordinate updates are announced through a polite live region after a short pause.

The graph displays at most five expressions at once. Invalid input is rejected by the same safe expression parser. Sampling skips invalid points and separates some detected discontinuities so a curve is not drawn straight through those gaps. Graph functions and viewport are not saved across reloads; startup adds `x^2` as an initial curve.

## Memory

Memory controls work in Standard and Scientific modes:

- **MC** clears the stored number.
- **MR** recalls it into the active calculator display.
- **M+** adds the current displayed number to memory.
- **M−** subtracts the current displayed number from memory.
- **MS** stores the current displayed number.

The memory value persists in browser `localStorage`.

## History

Successful Standard and Scientific calculations are stored newest first. Each entry offers copy and remove controls, and the panel can be cleared. History stores up to 50 entries and avoids adding consecutive duplicate expression/result pairs. Converter results and graph expressions are not recorded there.

## Themes and Responsive Layout

Calcora has dark and light themes. The current choice is saved to browser `localStorage`. The styles include responsive layout rules for smaller screens and a reduced-motion preference rule.

## Browser and Storage Notes

The page uses JavaScript modules and should be served over HTTP for a reliable local run. Theme, mode, memory, and history persistence rely on browser `localStorage`; the app uses safe fallbacks when storage access fails and shows a brief status message when a change cannot be saved. Copy buttons rely on the Clipboard API and browser permissions. Google Fonts are external requests and have CSS fallbacks.
