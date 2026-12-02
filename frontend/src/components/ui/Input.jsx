import { useId } from "react";

/**
 * Champ de formulaire : libellé + champ + message d'erreur de Laravel sous le champ.
 * Toutes les autres props (type, value, onChange, autoComplete…) vont directement à <input>.
 */
export default function Input({ label, error, id, className = "", ...props }) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;

  return (
    <div className={className}>
      <label htmlFor={inputId} className="mb-1 block text-sm font-semibold text-ink-900">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-ink-900 placeholder:text-ink-500 focus-visible:outline-2 focus-visible:outline-blood-600 ${error ? "border-blood-600" : "border-line"}`}
        {...props}
      />
      {error && (
        <p id={errorId} className="mt-1 text-sm text-blood-600">
          {error}
        </p>
      )}
    </div>
  );
}