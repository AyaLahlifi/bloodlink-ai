import { motion, useReducedMotion } from "motion/react";
import { formatDayTime, formatTime } from "../../lib/format";
import BloodGroupPill from "../ui/BloodGroupPill";
import Button from "../ui/Button";
import Card from "../ui/Card";
import StatusChip from "../ui/StatusChip";
import UrgencyBadge from "../ui/UrgencyBadge";

// Cascade des lignes : mêmes valeurs que StockTable (Stagger crée des <div>, interdits dans un tableau)
const BODY_VARIANTS = { hidden: {}, visible: { transition: { staggerChildren: 0.05 } } };
const ROW_VARIANTS = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } },
};

const COLUMNS = [
  "Groupe",
  "Quantité",
  "Délai",
  "Publiée le",
  "Échéance",
  "Donneurs alertés",
  "Réservations",
  "Statut",
  "Action",
];

const openLabel = (n) => (n > 1 ? `${n} demandes ouvertes` : `${n} demande ouverte`);

/**
 * Tableau des demandes en cours du centre (desktop, D38).
 * Affiche les données de GET /needs telles quelles ; le statut vient de Laravel.
 * Donneurs alertés = notified_count ; Réservations (N3) = bookings_count (rendez-vous non annulés).
 * - needs : demandes renvoyées par l'API
 * - syncedAt : heure du dernier chargement réussi
 * - onCloseNeed(need) : ouvre la fenêtre de clôture (D41)
 */
export default function NeedTable({ needs, syncedAt, onCloseNeed, className = "" }) {
  const reduceMotion = useReducedMotion();
  const count = needs.length;

  return (
    <Card as="section" aria-labelledby="need-table-title" className={` ${className}`}>
      <div>
        <h2 id="need-table-title" className="text-lg font-semibold text-ink-900">
          Demandes en cours
        </h2>
        <p className="mt-1 text-sm text-ink-500">{openLabel(count)} · quantités en poches</p>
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
                  className="px-5 py-3 text-xs font-medium whitespace-nowrap text-ink-500"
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
            {needs.map((need) => (
              <motion.tr
                key={need.id}
                variants={reduceMotion ? undefined : ROW_VARIANTS}
                className="border-t border-line"
              >
                <td className="px-5 py-4">
                  <BloodGroupPill group={need.blood_group} />
                </td>
                <td className="px-5 py-4 text-xl font-bold text-ink-900">{need.quantity}</td>
                <td className="px-5 py-4">
                  <UrgencyBadge urgency={need.urgency} />
                </td>
                <td className="px-5 py-4 text-sm whitespace-nowrap text-ink-500">
                  {formatDayTime(need.requested_at)}
                </td>
                <td className="px-5 py-4 text-sm whitespace-nowrap text-ink-500">
                  {formatDayTime(need.deadline_at)}
                </td>
                <td className="px-5 py-4 text-sm text-ink-900">{need.notified_count}</td>
                {/* N3 : réservations reçues (rendez-vous non annulés) ; « — » si la valeur manque */}
                <td className="px-5 py-4 text-sm text-ink-900">
                  {typeof need.bookings_count === "number" ? need.bookings_count : "—"}
                </td>
                <td className="px-5 py-4">
                  <StatusChip status={need.status} />
                </td>
                <td className="px-5 py-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onCloseNeed(need)}
                    aria-label={`Clôturer la demande ${need.blood_group.replace("-", "−")}`}
                  >
                    Clôturer
                  </Button>
                </td>
              </motion.tr>
            ))}
          </motion.tbody>
        </table>
      </div>

      <div className="-mx-5 -mb-5 flex flex-wrap justify-between gap-2 border-t border-line px-5 py-4 text-sm text-ink-500">
        <span>{openLabel(count)}</span>
        <span>Dernière synchronisation : {formatTime(syncedAt)}</span>
      </div>
    </Card>
  );
}