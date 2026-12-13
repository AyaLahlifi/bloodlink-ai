
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";

export default function SearchableSelect({
  label,
  options = [],
  value = "",
  onChange,
  onBlur,
  error,
  placeholder = "Choisir une ville",
  className = "",
}) {
  const id = useId();
  const inputRef = useRef(null);
  const typingRef = useRef(false);

  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);

  // Synchroniser les changements externes sans effacer la recherche en cours.
  useEffect(() => {
    if (typingRef.current) {
      typingRef.current = false;
      return;
    }

    setQuery(value || "");
  }, [value]);

  const filteredCities = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("fr");

    return options.filter((city) =>
      city.toLocaleLowerCase("fr").includes(normalizedQuery),
    );
  }, [options, query]);

  function handleChange(event) {
    const nextValue = event.target.value;

    typingRef.current = true;
    setQuery(nextValue);
    setOpen(true);

    // La saisie seule ne constitue pas une sélection.
    onChange?.({ target: { value: "" } });
  }

  function chooseCity(city) {
    typingRef.current = false;
    setQuery(city);
    setOpen(false);
    onChange?.({ target: { value: city } });
  }

  function clearSelection() {
    typingRef.current = false;
    setQuery("");
    setOpen(true);
    onChange?.({ target: { value: "" } });
    inputRef.current?.focus();
  }

  function handleKeyDown(event) {
    if (event.key === "Escape") {
      setOpen(false);
    }

    if (event.key === "Enter" && open && filteredCities.length > 0) {
      event.preventDefault();
      chooseCity(filteredCities[0]);
    }

    if (event.key === "ArrowDown") {
      setOpen(true);
    }
  }

  return (
    <div className={`relative ${className}`}>
      <label
        htmlFor={id}
        className="mb-1 block text-sm font-semibold text-ink-900"
      >
        {label}
      </label>

      <div className="relative">
        <Search
          size={17}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-500"
        />

        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          value={query}
          placeholder={query ? "" : placeholder}
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={handleChange}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            setOpen(false);
            onBlur?.();
          }}
          onKeyDown={handleKeyDown}
          className={`w-full rounded-lg border bg-white py-2.5 pl-10 pr-10 text-sm text-ink-900 placeholder:text-ink-500 focus-visible:outline-2 focus-visible:outline-blood-600 ${
            error ? "border-blood-600" : "border-line"
          }`}
        />

        {query ? (
          <button
            type="button"
            onClick={clearSelection}
            aria-label="Effacer la ville"
            className="absolute top-1/2 right-3 -translate-y-1/2 text-ink-500 hover:text-ink-900"
          >
            <X size={17} />
          </button>
        ) : (
          <ChevronDown
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-500"
          />
        )}
      </div>

      {open && (
        <div
          id={`${id}-list`}
          role="listbox"
          className="absolute z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-line bg-white py-1 shadow-lg"
        >
          {filteredCities.length > 0 ? (
            filteredCities.map((city) => (
              <button
                key={city}
                type="button"
                role="option"
                aria-selected={value === city}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => chooseCity(city)}
                className={`block w-full px-3 py-2 text-left text-sm hover:bg-blood-50 ${
                  value === city
                    ? "bg-blood-50 font-semibold text-blood-700"
                    : "text-ink-900"
                }`}
              >
                {city}
              </button>
            ))
          ) : (
            <p className="px-3 py-3 text-sm text-ink-500">
              Aucune ville trouvée.
            </p>
          )}
        </div>
      )}

      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-blood-600">
          {error}
        </p>
      )}
    </div>
  );
}
