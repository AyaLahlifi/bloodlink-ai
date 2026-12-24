import { ROLES } from "../../lib/roles";

// Les pastilles, dans l'ordre d'affichage. value "" = tous les rôles (pas de filtre ?role=).
// Libellés au pluriel, propres à ce filtre (ROLE_LABELS est au singulier).
const OPTIONS = [
  { value: "", label: "Tous", countKey: "all" },
  { value: ROLES.donor, label: "Donneurs", countKey: ROLES.donor },
  { value: ROLES.manager, label: "Responsables", countKey: ROLES.manager },
  { value: ROLES.staff, label: "Personnel médical", countKey: ROLES.staff },
  { value: ROLES.admin, label: "Admins", countKey: ROLES.admin },
];

/**
 * Filtre par rôle de la page Admin (pastilles).
 * - value : le rôle choisi ("" pour tous)
 * - onChange(role) : appelée au clic ; la page recharge alors GET /users?role=… (page 1)
 * - counts : facultatif, { all, donneur, responsable, personnel_medical, admin }
 *   avec les meta.total de Laravel. Absent ou incomplet → pas de nombre affiché.
 * Les pastilles défilent horizontalement sur mobile.
 */
export default function RoleFilter({ value, onChange, counts, className = "" }) {
  return (
    <div
      role="group"
      aria-label="Filtrer par rôle"
      className={`flex gap-2 overflow-x-auto pb-1 ${className}`}
    >
      {OPTIONS.map((option) => {
        const active = option.value === value;
        const count = counts?.[option.countKey];

        return (
          <button
            key={option.countKey}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600 motion-reduce:transition-none ${
              active
                ? "border-blood-600 bg-blood-600 text-white"
                : "border-line bg-white text-ink-900 hover:bg-page"
            }`}
          >
            {option.label}
            {count !== undefined && (
              <span className={`text-xs font-medium ${active ? "text-white" : "text-ink-500"}`}>
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}