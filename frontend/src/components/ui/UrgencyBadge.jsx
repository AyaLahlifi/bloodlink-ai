
/**
 * Étiquette de délai d'une demande de sang.
 * urgency : la valeur envoyée par Laravel ("24h", "48h" ou "72h")
 * Affiche « Sous 24 h », « Sous 48 h »…
 */
export default function UrgencyBadge({ urgency, className = "" }) {
  // "24h" devient "24 h"
  const delay = urgency.replace("h", " h");

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-blood-50 px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-blood-600 ${className}`}
    >
      <span
        aria-hidden="true"
        className="size-1.5 rounded-full bg-current"
      />
      <span className="sr-only">Délai : </span>
      Sous {delay}
    </span>
  );
}
