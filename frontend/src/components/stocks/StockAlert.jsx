import { TriangleAlert } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

// D24 : « O- » reçu de Laravel, « O− » affiché
const groupLabel = (group) => group.replace("-", "−");
const bags = (count) => `${count} ${count > 1 ? "poches" : "poche"}`;

/**
 * Bandeau « groupes sous leur seuil » (maquettes 5 et 6).
 * Le statut vient TOUJOURS de Laravel (level) : on ne recalcule rien ici.
 * - variante complète (desktop, sous le tableau) : titre + groupe prioritaire ;
 * - variante compacte (mobile, au-dessus des cartes) : une seule ligne.
 * N'affiche rien si tous les groupes sont « suffisant ».
 */
export default function StockAlert({ stocks, compact = false, className = "" }) {
  const reduceMotion = useReducedMotion();

  const belowThreshold = stocks.filter((stock) => stock.level !== "suffisant");
  if (belowThreshold.length === 0) return null;

  const count = belowThreshold.length;
  const title =
    count > 1 ? `${count} groupes sont sous leur seuil.` : "1 groupe est sous son seuil.";

  // Priorité : le premier groupe « critique » dans l'ordre de l'API, sinon le premier « faible »
  const priority = belowThreshold.find((stock) => stock.level === "critique") ?? belowThreshold[0];

  return (
    <div role="status" className={`flex gap-3 rounded-card bg-blood-50 px-5 py-4 ${className}`}>
      {/* Pulsation douce, une seule fois (FRONTEND.md, « Alerte IA / pénurie ») */}
      <motion.span
        aria-hidden="true"
        className="mt-0.5 shrink-0 text-blood-600"
        initial={reduceMotion ? false : { scale: 1 }}
        animate={reduceMotion ? undefined : { scale: [1, 1.2, 1] }}
        transition={{ duration: 1.2, ease: "easeInOut" }}
      >
        <TriangleAlert className="size-5" />
      </motion.span>

      {compact ? (
        <p className="font-semibold text-blood-600">
          {count} {count > 1 ? "groupes sous leur seuil" : "groupe sous son seuil"}
        </p>
      ) : (
        <div className="space-y-1">
          <p className="font-semibold text-blood-600">{title}</p>
          <p className="text-sm text-blood-800">
            Priorité au groupe {groupLabel(priority.blood_group)} : {bags(priority.quantity)}{" "}
            disponibles pour un seuil de {priority.threshold}. Publiez une demande pour renforcer
            les réserves.
          </p>
        </div>
      )}
    </div>
  );
}