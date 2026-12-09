import { CalendarCheck, CalendarClock, CalendarX, Check, Droplet, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDayTime } from "../../lib/format";
import BloodGroupPill from "../ui/BloodGroupPill";
import Button from "../ui/Button";
import Card from "../ui/Card";
import StatusChip from "../ui/StatusChip";
import UrgencyBadge from "../ui/UrgencyBadge";

// Les 4 types de NotificationType (Laravel) : icône, couleurs (tokens) et libellé
const TYPES = {
  alerte_besoin: { icon: Droplet, circle: "bg-blood-50 text-blood-600", label: "Alerte besoin" },
  confirmation_rdv: { icon: CalendarCheck, circle: "bg-ok-50 text-ok-700", label: "Rendez-vous confirmé" },
  rappel_rdv: { icon: CalendarClock, circle: "bg-warn-50 text-warn-700", label: "Rappel de rendez-vous" },
  annulation_rdv: { icon: CalendarX, circle: "bg-page text-ink-500", label: "Rendez-vous annulé" },
};
const FALLBACK_TYPE = { icon: Droplet, circle: "bg-page text-ink-500", label: "Notification" };

// AppointmentStatus (Laravel) : StatusChip ne connaît pas ces valeurs, on ne le modifie pas
const APPOINTMENT_STATUS = {
  en_attente: "En attente",
  confirme: "Confirmé",
  annule: "Annulé",
  honore: "Honoré",
};

/**
 * Une notification du donneur (US5), affichée telle que la renvoie GET /my/notifications.
 * - notification : { id, type, message, blood_request, appointment, read_at, created_at }
 * - onMarkRead(notification) : bouton « Marquer comme lue » (seulement si non lue)
 * - busy : désactive le bouton pendant un envoi
 * Besoin encore ouvert → « Réserver un créneau » ouvre /donneur/reserver?besoin=ID (US6) ;
 * si la demande a expiré entre-temps, la page de réservation affiche « plus disponible ».
 */
export default function NotificationItem({ notification, onMarkRead, busy = false }) {
  const { type, message, blood_request: need, appointment, read_at: readAt, created_at: createdAt } =
    notification;
  const unread = readAt === null;
  const config = TYPES[type] ?? FALLBACK_TYPE;
  const Icon = config.icon;
  const quantity = need?.quantity;
  const canReserve =
    type === "alerte_besoin" &&
    need?.status === "ouverte" &&
    Boolean(need?.id);

  return (
    <Card as="article" aria-label={`${config.label}${unread ? ", non lue" : ""}`} className=" relative overflow-hidden">
      {/* Bande rouge à gauche : notification non lue */}
      {unread && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-blood-600" />}

      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className={`flex size-10 shrink-0 items-center justify-center rounded-full ${config.circle}`}
        >
          <Icon className="size-5" />
        </span>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <p className="flex items-center gap-2 text-sm font-semibold text-ink-900">
              {unread && <span aria-hidden="true" className="size-2 rounded-full bg-blood-600" />}
              {config.label}
            </p>
            <p className="text-xs text-ink-500">{formatDayTime(createdAt)}</p>
          </div>

          <p className={`text-sm ${unread ? "text-ink-900" : "text-ink-500"}`}>{message}</p>

          {/* Le besoin lié (alerte_besoin) : même format que /needs */}
          {need && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg bg-page px-3 py-2 text-sm">
              <BloodGroupPill group={need.blood_group} />
              <span className="font-semibold text-ink-900">
                {quantity} {quantity > 1 ? "poches" : "poche"}
              </span>
              <UrgencyBadge urgency={need.urgency} />
              {need.center?.name && (
                <span className="inline-flex items-center gap-1 text-ink-500">
                  <MapPin aria-hidden="true" className="size-4" />
                  {need.center.name}
                </span>
              )}
              {need.status !== "ouverte" && <StatusChip status={need.status} />}
            </div>
          )}

          {/* Le rendez-vous lié : Laravel n'envoie que { id, status, reserved_at } */}
          {appointment && (
            <p className="text-sm text-ink-500">
              Rendez-vous : {APPOINTMENT_STATUS[appointment.status] ?? appointment.status} ·
              réservé le {formatDayTime(appointment.reserved_at)}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2">
            {canReserve && (
              <Link
                to={`/donneur/reserver?besoin=${need.id}`}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-blood-600 hover:bg-blood-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600"
              >
                Réserver un créneau
              </Link>
            )}
            {unread && (
              <Button
                variant="secondary"
                size="sm"
                icon={Check}
                onClick={() => onMarkRead(notification)}
                disabled={busy}
              >
                Marquer comme lue
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}