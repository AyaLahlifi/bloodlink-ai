import { useId } from "react";
import { ChevronDown } from "lucide-react";

/**
 * Liste déroulante : libellé + <select> + message d'erreur de Laravel sous le champ.
 * options : tableau de textes (["O+", "O-"]) ou d'objets ([{ value: "24h", label: "Sous 24 h" }])
 * placeholder : texte affiché tant que rien n'est choisi (ex. "Choisir un groupe")
 * Toutes les autres props (value, onChange, name…) vont directement à <select>.
 */
export default function Select({
  label,
  error,
  options,
  placeholder,
  id,
  className = "",
  ...props
}) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const errorId = `${selectId}-error`;

  return (
    <div className={className}>
      <label htmlFor={selectId} className="mb-1 block text-sm font-semibold text-ink-900">
        {label}
      </label>

      <div className="relative">
        <select
          id={selectId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`w-full appearance-none rounded-lg border bg-white py-2.5 pl-3 pr-10 text-sm text-ink-900 focus-visible:outline-2 focus-visible:outline-blood-600 ${error ? "border-blood-600" : "border-line"}`}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => {
            // Accepte "O+" aussi bien que { value: "O+", label: "O+" }
            const value = typeof option === "string" ? option : option.value;
            const text = typeof option === "string" ? option : option.label;
            return (
              <option key={value} value={value}>
                {text}
              </option>
            );
          })}
        </select>

        <ChevronDown
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-500"
        />
      </div>

      {error && (
        <p id={errorId} className="mt-1 text-sm text-blood-600">
          {error}
        </p>
      )}
    </div>
  );
}