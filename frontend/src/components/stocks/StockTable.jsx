import { SlidersHorizontal } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { formatDay, formatTime } from "../../lib/format";
import BloodGroupPill from "../ui/BloodGroupPill";
import Button from "../ui/Button";
import Card from "../ui/Card";
import StatusChip from "../ui/StatusChip";

// Cascade des lignes (FRONTEND.md : staggerChildren 0.05, 300 ms) — mêmes valeurs que Stagger,
// mais sur <tbody>/<tr> : Stagger et StaggerItem créent des <div>, interdits dans un tableau.
const BODY_VARIANTS = { hidden: {}, visible: { transition: { staggerChildren: 0.05 } } };
const ROW_VARIANTS = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } },
};

const COLUMNS = ["Groupe", "Quantité", "Seuil", "Mise à jour", "Statut", "Action"];

/**
 * Tableau des stocks du centre (maquette 5, desktop).
 * Affiche les données de GET /stocks telles quelles ; le statut (level) vient de Laravel.
 * - stocks : tableau renvoyé par l'API
 * - syncedAt : heure du dernier chargement réussi (D30)
 * - onEdit(stock) : ouvre la fenêtre de modification (étape 5.5)
 */
export default function StockTable({ stocks, syncedAt, onEdit, className = "" }) {
  const reduceMotion = useReducedMotion();
  const count = stocks.length;

  return (
    <Card as="section" aria-labelledby="stock-table-title" className={className}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="stock-table-title" className="text-lg font-semibold text-ink-900">
            Disponibilités du centre
          </h2>
          <p className="mt-1 text-sm text-ink-500">
            {count} groupes suivis · quantités en poches
          </p>
        </div>
        {/* D31 : icône décorative, aucun filtrage prévu */}
        <SlidersHorizontal aria-hidden="true" className="size-5 shrink-0 text-ink-500" />
      </div>

      {/* -mx-5 : le tableau va d'un bord à l'autre de la carte (Card a un padding p-5) */}
      <div className="-mx-5 mt-5 overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-page">
            <tr>
              {COLUMNS.map((column) => (
                <th
                  key={column}
                  scope="col"
                  className="px-5 py-3 text-xs font-medium text-ink-500"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <motion.tbody
            variants={BODY_VARIANTS}
            initial={reduceMotion ? false : "hidden"}
            animate="visible"
          >
            {stocks.map((stock) => {
              const critical = stock.level === "critique";
              return (
                <motion.tr
                  key={stock.id}
                  variants={reduceMotion ? undefined : ROW_VARIANTS}
                  className={`border-t border-line ${critical ? "bg-blood-50/40" : ""}`}
                >
                  <td className="px-5 py-4">
                    <BloodGroupPill group={stock.blood_group} />
                  </td>
                  <td
                    className={`px-5 py-4 text-xl font-bold ${critical ? "text-blood-600" : "text-ink-900"}`}
                  >
                    {stock.quantity}
                  </td>
                  <td className="px-5 py-4 text-sm text-ink-500">{stock.threshold}</td>
                  <td className="px-5 py-4 text-sm text-ink-500">{formatDay(stock.updated_at)}</td>
                  <td className="px-5 py-4">
                    <StatusChip status={stock.level} />
                  </td>
                  <td className="px-5 py-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEdit(stock)}
                      aria-label={`Modifier le stock ${stock.blood_group.replace("-", "−")}`}
                    >
                      Modifier
                    </Button>
                  </td>
                </motion.tr>
              );
            })}
          </motion.tbody>
        </table>
      </div>

      <div className="-mx-5 -mb-5 flex flex-wrap justify-between gap-2 border-t border-line px-5 py-4 text-sm text-ink-500">
        <span>
          1–{count} sur {count} groupes
        </span>
        <span>Dernière synchronisation : {formatTime(syncedAt)}</span>
      </div>
    </Card>
  );
}