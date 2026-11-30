import type { ComponentProps } from "react";

/** Accepts every <button> prop, including `ref` (passed through to the element). */
interface ButtonProps extends ComponentProps<"button"> {
  variant?: "primary" | "secondary" | "link";
  loading?: boolean;
}

export function Button({
  variant = "primary",
  loading = false,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={["button", `button--${variant}`, className]
        .filter(Boolean)
        .join(" ")}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? "Please wait…" : children}
    </button>
  );
}
