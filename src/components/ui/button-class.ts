/** Shared look for buttons and links styled as buttons; the rules live in src/app/royal.css. */
export type ButtonVariant = "primary" | "secondary" | "danger" | "gold";

const variants: Record<ButtonVariant, string> = {
  primary: "btn-primary", secondary: "btn-secondary", danger: "btn-danger", gold: "btn-gold",
};

export const buttonClass = (variant: ButtonVariant = "primary", className = "") =>
  `btn ${variants[variant]} inline-flex min-h-11 items-center justify-center gap-2 px-5 py-2 font-medium ${className}`.trim();
