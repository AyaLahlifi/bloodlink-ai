
import { useId } from "react";

export default function Input({
  label,
  error,
  id,
  className = "",
  rightElement,
  "aria-describedby": describedBy,
  ...props
}) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;

  const describedByIds =
    [describedBy, error ? errorId : null].filter(Boolean).join(" ") ||
    undefined;

  const input = (
    <input
      id={inputId}
      aria-invalid={Boolean(error)}
      aria-describedby={describedByIds}
      className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-ink-900 placeholder:text-ink-500 focus-visible:outline-2 focus-visible:outline-blood-600 ${
        rightElement ? "pr-12" : ""
      } ${error ? "border-blood-600" : "border-line"}`}
      {...props}
    />
  );

  return (
    <div className={className}>
      <label
        htmlFor={inputId}
        className="mb-1 block text-sm font-semibold text-ink-900"
      >
        {label}
      </label>

      {rightElement ? (
        <div className="relative">
          {input}
          <div className="absolute inset-y-0 right-0 flex items-center pr-1">
            {rightElement}
          </div>
        </div>
      ) : (
        input
      )}

      {error && (
        <p id={errorId} className="mt-1 text-sm text-blood-600">
          {error}
        </p>
      )}
    </div>
  );
}
