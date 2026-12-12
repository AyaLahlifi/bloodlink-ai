// Valeur envoyée par Laravel → texte affiché + famille de couleur
const STATUSES = {
  // Niveau de stock
  suffisant: { label: "Suffisant", tone: "ok" },
  faible: { label: "Faible", tone: "warn" },
  critique: { label: "Critique", tone: "danger" },

  // Statut d'une demande de sang
  ouverte: { label: "Ouverte", tone: "warn" },
  satisfaite: { label: "Satisfaite", tone: "ok" },
  expiree: { label: "Expirée", tone: "neutral" },
  annulee: { label: "Annulée", tone: "neutral" },

  // Statut d'un rendez-vous (AppointmentStatus, US6 — D72)
  en_attente: { label: "En attente", tone: "warn" },
  confirme: { label: "Confirmé", tone: "ok" },
  annule: { label: "Annulé", tone: "neutral" },
  honore: { label: "Don effectué", tone: "ok" },
};

// Couleurs de chaque famille
const TONES = {
  ok: "bg-ok-50 text-ok-700",
  warn: "bg-warn-50 text-warn-700",
  danger: "bg-blood-50 text-blood-600",
  neutral: "bg-page text-ink-500 ring-1 ring-line",
};

/**
 * Étiquette de statut avec un point de couleur.
 * status : la valeur envoyée par Laravel ("critique", "ouverte", "confirme"…)
 */
export default function StatusChip({ status, className = "" }) {
  // Valeur inconnue : affichage en gris
  const { label, tone } = STATUSES[status] ?? {
    label: status,
    tone: "neutral",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium whitespace-nowrap ${TONES[tone]} ${className}`}
    >
      <span
        aria-hidden="true"
        className="size-1.5 rounded-full bg-current"
      />
      {label}
    </span>
  );
}