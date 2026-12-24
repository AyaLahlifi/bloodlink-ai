import { ROLE_LABELS, ROLES } from "../../lib/roles";

// D59 : une couleur par rôle, uniquement avec les tokens de index.css
const ROLE_STYLES = {
  [ROLES.donor]: "bg-blood-50 text-blood-600",
  [ROLES.manager]: "bg-sky-50 text-ink-900",
  [ROLES.staff]: "bg-ok-50 text-ok-700",
  [ROLES.admin]: "bg-warn-50 text-warn-700",
};

// Rôle inconnu (cas imprévu) : style neutre, et la valeur brute de Laravel comme texte
const FALLBACK_STYLE = "bg-page text-ink-500";

/**
 * Badge du rôle d'un compte (page Admin).
 * - role : la valeur renvoyée par Laravel ("donneur", "responsable", "personnel_medical", "admin")
 * Le libellé vient de ROLE_LABELS (lib/roles.js), comme dans la sidebar.
 */
export default function RoleBadge({ role, className = "" }) {
  const style = ROLE_STYLES[role] ?? FALLBACK_STYLE;
  const label = ROLE_LABELS[role] ?? role;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${style} ${className}`}
    >
      {label}
    </span>
  );
}