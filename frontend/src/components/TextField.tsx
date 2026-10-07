import { useId } from "react";
import type { InputHTMLAttributes } from "react";

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

/** A labelled input. Spread React Hook Form's `register(...)` onto it. */
export function TextField({
  label,
  error,
  hint,
  id,
  ...props
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const describedBy = error
    ? `${inputId}-error`
    : hint
      ? `${inputId}-hint`
      : undefined;

  return (
    <div className="field">
      <label htmlFor={inputId}>{label}</label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...props}
      />
      {error ? (
        <small id={`${inputId}-error`} className="field__error">
          {error}
        </small>
      ) : (
        hint && (
          <small id={`${inputId}-hint`} className="field__hint">
            {hint}
          </small>
        )
      )}
    </div>
  );
}
