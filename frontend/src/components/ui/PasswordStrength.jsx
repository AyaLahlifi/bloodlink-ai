
import { Check, X } from "lucide-react";
import { passwordStrength } from "../../lib/passwordStrength";

const CRITERIA = [
  { key: "length", label: "8 à 64 caractères" },
  { key: "lower", label: "Une lettre minuscule" },
  { key: "upper", label: "Une lettre majuscule" },
  { key: "digit", label: "Un chiffre" },
  { key: "symbol", label: "Un symbole (ex. ! ? # @ _)" },
];

const LEVELS = {
  faible: {
    label: "faible",
    bar: "bg-blood-600",
    text: "text-blood-600",
  },
  moyen: {
    label: "moyen",
    bar: "bg-warn-700",
    text: "text-warn-700",
  },
  fort: {
    label: "fort",
    bar: "bg-ok-700",
    text: "text-ok-700",
  },
};

export default function PasswordStrength({
  password = "",
  id,
  className = "",
}) {
  const { checks, met, level } = passwordStrength(password);
  const style = LEVELS[level];
  const empty = password === "";

  return (
    <div id={id} className={`space-y-2 ${className}`}>
      <div className="flex items-center gap-3">
        <div
          aria-hidden="true"
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"
        >
          <div
            className={`h-full rounded-full transition-[width] motion-reduce:transition-none ${style.bar}`}
            style={{ width: `${(met / CRITERIA.length) * 100}%` }}
          />
        </div>

        <p
          aria-live="polite"
          className={`text-xs font-semibold ${
            empty ? "text-ink-500" : style.text
          }`}
        >
          {empty ? "Force du mot de passe" : `Force : ${style.label}`}
        </p>
      </div>

      <ul className="grid gap-1 text-xs sm:grid-cols-2">
        {CRITERIA.map(({ key, label }) => {
          const ok = checks[key];
          const Icon = ok ? Check : X;

          return (
            <li
              key={key}
              className={`flex items-center gap-1.5 ${
                ok ? "text-ok-700" : "text-ink-500"
              }`}
            >
              <Icon size={14} aria-hidden="true" className="shrink-0" />
              {label}
              <span className="sr-only">
                {ok ? " : rempli" : " : manquant"}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
