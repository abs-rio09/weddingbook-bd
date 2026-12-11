/**
 * Design tokens from docs/ui/DESIGN_SYSTEM.md (v0.4).
 * globals.css mirrors these values; tests/unit/design-tokens.test.ts keeps both in sync.
 */
export const colorTokens = {
  primary: "#70283D",
  ivory: "#F8F4ED",
  gold: "#B89559",
  text: "#262320",
  muted: "#625D58",
  surface: "#FFFFFF",
  border: "#D8CFC5",
  controlBorder: "#81766C",
  focus: "#155C70",
  success: "#146347",
  warning: "#805000",
  danger: "#A52E39",
  info: "#155C70",
} as const;

export type ColorToken = keyof typeof colorTokens;

/** Intended opaque foreground/background pairs and their WCAG target ratio. */
export const contrastPairs: ReadonlyArray<{
  fg: ColorToken;
  bg: ColorToken;
  min: number;
}> = [
  { fg: "text", bg: "ivory", min: 4.5 },
  { fg: "text", bg: "surface", min: 4.5 },
  { fg: "surface", bg: "primary", min: 4.5 },
  { fg: "primary", bg: "ivory", min: 4.5 },
  { fg: "muted", bg: "ivory", min: 4.5 },
  { fg: "muted", bg: "surface", min: 4.5 },
  { fg: "success", bg: "surface", min: 4.5 },
  { fg: "warning", bg: "surface", min: 4.5 },
  { fg: "danger", bg: "surface", min: 4.5 },
  { fg: "info", bg: "surface", min: 4.5 },
  { fg: "focus", bg: "ivory", min: 3 },
  { fg: "controlBorder", bg: "surface", min: 3 },
  { fg: "controlBorder", bg: "ivory", min: 3 },
  { fg: "text", bg: "gold", min: 4.5 },
];
