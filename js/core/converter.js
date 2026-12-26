// =========================================================
// Calcora Pure Unit Converter Engine
// Data-driven unit definitions and conversion formulas.
// Contains ZERO DOM code and zero eval()/Function().
// Data Storage uses decimal (base 10) SI units:
// 1 Byte = 8 Bits, 1 KB = 1000 B, 1 MB = 1000 KB, etc.
// =========================================================

export const CONVERTER_CATEGORIES = {
  length: {
    label: "Length",
    defaultFrom: "km",
    defaultTo: "m",
    units: {
      mm: { label: "Millimeter", symbol: "mm", factor: 0.001 },
      cm: { label: "Centimeter", symbol: "cm", factor: 0.01 },
      m: { label: "Meter", symbol: "m", factor: 1 },
      km: { label: "Kilometer", symbol: "km", factor: 1000 },
      in: { label: "Inch", symbol: "in", factor: 0.0254 },
      ft: { label: "Foot", symbol: "ft", factor: 0.3048 },
      yd: { label: "Yard", symbol: "yd", factor: 0.9144 },
      mi: { label: "Mile", symbol: "mi", factor: 1609.344 },
    },
  },
  weight: {
    label: "Weight / Mass",
    defaultFrom: "kg",
    defaultTo: "g",
    units: {
      mg: { label: "Milligram", symbol: "mg", factor: 1e-6 },
      g: { label: "Gram", symbol: "g", factor: 0.001 },
      kg: { label: "Kilogram", symbol: "kg", factor: 1 },
      t: { label: "Metric Ton", symbol: "t", factor: 1000 },
      oz: { label: "Ounce", symbol: "oz", factor: 0.028349523125 },
      lb: { label: "Pound", symbol: "lb", factor: 0.45359237 },
    },
  },
  temperature: {
    label: "Temperature",
    defaultFrom: "c",
    defaultTo: "f",
    isFormulaBased: true,
    units: {
      c: { label: "Celsius", symbol: "°C" },
      f: { label: "Fahrenheit", symbol: "°F" },
      k: { label: "Kelvin", symbol: "K" },
    },
  },
  area: {
    label: "Area",
    defaultFrom: "m2",
    defaultTo: "ft2",
    units: {
      m2: { label: "Square Meter", symbol: "m²", factor: 1 },
      km2: { label: "Square Kilometer", symbol: "km²", factor: 1e6 },
      ft2: { label: "Square Foot", symbol: "ft²", factor: 0.09290304 },
      yd2: { label: "Square Yard", symbol: "yd²", factor: 0.83612736 },
      acre: { label: "Acre", symbol: "ac", factor: 4046.8564224 },
      ha: { label: "Hectare", symbol: "ha", factor: 10000 },
    },
  },
  volume: {
    label: "Volume",
    defaultFrom: "l",
    defaultTo: "ml",
    units: {
      ml: { label: "Milliliter", symbol: "mL", factor: 0.001 },
      l: { label: "Liter", symbol: "L", factor: 1 },
      m3: { label: "Cubic Meter", symbol: "m³", factor: 1000 },
      gal: { label: "US Gallon", symbol: "gal", factor: 3.785411784 },
      cup: { label: "US Cup", symbol: "cup", factor: 0.2365882365 },
    },
  },
  speed: {
    label: "Speed",
    defaultFrom: "kmh",
    defaultTo: "mps",
    units: {
      mps: { label: "Meter/Second", symbol: "m/s", factor: 1 },
      kmh: { label: "Kilometer/Hour", symbol: "km/h", factor: 1 / 3.6 },
      mph: { label: "Mile/Hour", symbol: "mph", factor: 0.44704 },
      kn: { label: "Knot", symbol: "kn", factor: 1852 / 3600 },
    },
  },
  time: {
    label: "Time",
    defaultFrom: "hr",
    defaultTo: "min",
    units: {
      ms: { label: "Millisecond", symbol: "ms", factor: 0.001 },
      s: { label: "Second", symbol: "s", factor: 1 },
      min: { label: "Minute", symbol: "min", factor: 60 },
      hr: { label: "Hour", symbol: "hr", factor: 3600 },
      day: { label: "Day", symbol: "d", factor: 86400 },
      wk: { label: "Week", symbol: "wk", factor: 604800 },
    },
  },
  storage: {
    label: "Data Storage (Base 10)",
    note: "Decimal (base 10) SI units: 1 Byte = 8 Bits, 1 KB = 1,000 Bytes.",
    defaultFrom: "kb",
    defaultTo: "b",
    units: {
      bit: { label: "Bit", symbol: "bit", factor: 0.125 },
      b: { label: "Byte", symbol: "B", factor: 1 },
      kb: { label: "Kilobyte (10³ B)", symbol: "KB", factor: 1e3 },
      mb: { label: "Megabyte (10⁶ B)", symbol: "MB", factor: 1e6 },
      gb: { label: "Gigabyte (10⁹ B)", symbol: "GB", factor: 1e9 },
      tb: { label: "Terabyte (10¹² B)", symbol: "TB", factor: 1e12 },
    },
  },
};

function convertTemperature(value, fromUnit, toUnit) {
  if (fromUnit === toUnit) {
    return value;
  }

  let celsius;
  if (fromUnit === "c") {
    celsius = value;
  } else if (fromUnit === "f") {
    celsius = ((value - 32) * 5) / 9;
  } else if (fromUnit === "k") {
    celsius = value - 273.15;
  } else {
    return NaN;
  }

  if (toUnit === "c") {
    return celsius;
  }
  if (toUnit === "f") {
    return (celsius * 9) / 5 + 32;
  }
  if (toUnit === "k") {
    return celsius + 273.15;
  }
  return NaN;
}

export function formatConvertedNumber(value) {
  if (!Number.isFinite(value)) {
    return "";
  }

  const normalized =
    Object.is(value, -0) || Math.abs(value) < 1e-12 ? 0 : value;
  const abs = Math.abs(normalized);

  if (abs !== 0 && (abs >= 1e12 || abs < 1e-8)) {
    return normalized.toExponential(8).replace(/\.?0+e/, "e");
  }

  return String(Number(normalized.toPrecision(10)));
}

export function parseNumericInput(rawInput) {
  if (rawInput === null || rawInput === undefined) {
    return { empty: true, valid: false, value: null };
  }

  const text = String(rawInput).trim();
  if (text === "") {
    return { empty: true, valid: false, value: null };
  }

  // Require standard decimal or scientific number syntax
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(text)) {
    return { empty: false, valid: false, value: null };
  }

  const parsed = Number(text);
  if (!Number.isFinite(parsed)) {
    return { empty: false, valid: false, value: null };
  }

  return { empty: false, valid: true, value: parsed };
}

export function convertValue({ categoryKey, fromUnit, toUnit, rawInput }) {
  const category = CONVERTER_CATEGORIES[categoryKey];
  if (!category) {
    return { ok: false, empty: false, error: "Unknown category" };
  }

  const fromSpec = category.units[fromUnit];
  const toSpec = category.units[toUnit];
  if (!fromSpec || !toSpec) {
    return { ok: false, empty: false, error: "Unknown unit" };
  }

  const parsed = parseNumericInput(rawInput);
  if (parsed.empty) {
    return {
      ok: true,
      empty: true,
      value: null,
      formatted: "—",
      summary: "Enter a value to convert",
    };
  }

  if (!parsed.valid) {
    return {
      ok: false,
      empty: false,
      error: "Enter a valid number",
    };
  }

  let result;
  if (category.isFormulaBased) {
    result = convertTemperature(parsed.value, fromUnit, toUnit);
  } else if (fromUnit === toUnit) {
    result = parsed.value;
  } else {
    result = (parsed.value * fromSpec.factor) / toSpec.factor;
  }

  if (!Number.isFinite(result)) {
    return {
      ok: false,
      empty: false,
      error: "Result out of range",
    };
  }

  const formattedInput = formatConvertedNumber(parsed.value);
  const formattedOutput = formatConvertedNumber(result);

  return {
    ok: true,
    empty: false,
    value: result,
    formatted: formattedOutput,
    summary: `${formattedInput} ${fromSpec.symbol} = ${formattedOutput} ${toSpec.symbol}`,
  };
}
