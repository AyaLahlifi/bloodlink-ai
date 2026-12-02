
/**
 * Carte chiffre du tableau de bord (maquette 3) : libellé + icône, grand chiffre, légende.
 * label : "Stock total"   value : 182   caption : "poches disponibles"
 * icon : une icône lucide-react (ex. Droplets)
 * alert : true → version rouge (carte « Alertes »)
 */
export default function StatCard({
  label,
  value,
  caption,
  icon: Icon,
  alert = false,
  className = "",
}) {
  // 1820 → "1 820" : séparateur de milliers à la française
  const display = typeof value === "number" ? value.toLocaleString("fr-FR") : value;
  const accent = alert ? "text-blood-600" : "text-ink-500";

  return (
    <div
      className={`flex flex-col gap-2 rounded-card border bg-white p-4 shadow-sm ${alert ? "border-blood-600/30" : "border-line"} ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-ink-500">{label}</p>
        {Icon && <Icon size={20} aria-hidden="true" className={accent} />}
      </div>

      <p className={`text-3xl font-extrabold ${alert ? "text-blood-600" : "text-ink-900"}`}>
        {display}
      </p>

      {caption && <p className={`text-sm ${accent}`}>{caption}</p>}
    </div>
  );
}
