import { formatDayTime } from "../../lib/format";
import BloodGroupPill from "../ui/BloodGroupPill";
import Button from "../ui/Button";
import Card from "../ui/Card";
import StatusChip from "../ui/StatusChip";
import UrgencyBadge from "../ui/UrgencyBadge";

/**
 * N3 : « 3 réservations » / « 1 réservation » / « Aucune réservation ».
 * bookings_count absent ou non numérique → null : rien n'est affiché (aucun nombre inventé).
 */
function bookingsLabel(count) {
  if (typeof count !== "number") return null;
  if (count === 0) return "Aucune réservation";
  return count > 1 ? `${count} réservations` : "1 réservation";
}

/**
 * Carte d'une demande en cours, version mobile (D39).
 * Distincte de NeedCard (carte publique avec « Réserver »).
 * - need : une demande de GET /needs, affichée telle quelle
 *   (notified_count = donneurs alertés ; N3 : bookings_count = rendez-vous reçus, annulés exclus)
 * - onCloseNeed(need) : ouvre la fenêtre de clôture (D41)
 */
export default function NeedRequestCard({ need, onCloseNeed }) {
  const alerted = need.notified_count;
  const bookings = bookingsLabel(need.bookings_count);

  return (
    <Card as="article" aria-label={`Demande ${need.blood_group.replace("-", "−")}`}>
      <div className="flex items-center justify-between gap-3">
        <BloodGroupPill group={need.blood_group} />
        <StatusChip status={need.status} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <p className="flex items-baseline gap-2">
          <span className="text-3xl font-bold text-ink-900">{need.quantity}</span>
          <span className="text-ink-500">{need.quantity > 1 ? "poches" : "poche"}</span>
        </p>
        <UrgencyBadge urgency={need.urgency} />
      </div>

      <div className="mt-3 space-y-1 text-sm text-ink-500">
        <p>Échéance le {formatDayTime(need.deadline_at)}</p>
        <p>
          {alerted} {alerted > 1 ? "donneurs alertés" : "donneur alerté"}
          {bookings && (
            <>
              {" · "}
              <span className="font-medium text-ink-900">{bookings}</span>
            </>
          )}
        </p>
      </div>

      <div className="mt-2 flex justify-end">
        <Button variant="ghost" size="sm" onClick={() => onCloseNeed(need)}>
          Clôturer
        </Button>
      </div>
    </Card>
  );
}