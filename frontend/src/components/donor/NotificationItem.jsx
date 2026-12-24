import {
  CalendarCheck,
  CalendarClock,
  CalendarX,
  Check,
  Droplet,
  MapPin,
  HeartHandshake,
  Share2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { formatDayTime } from "../../lib/format";
import BloodGroupPill from "../ui/BloodGroupPill";
import Button from "../ui/Button";
import Card from "../ui/Card";
import StatusChip from "../ui/StatusChip";
import UrgencyBadge from "../ui/UrgencyBadge";

// Types de notification Laravel
const TYPES = {
  alerte_besoin: {
    icon: Droplet,
    circle: "bg-blood-50 text-blood-600",
    label: "Alerte besoin",
  },
  relais_besoin: {
    icon: HeartHandshake,
    circle: "bg-blood-50 text-blood-600",
    label: "Relais besoin",
  },
  confirmation_rdv: {
    icon: CalendarCheck,
    circle: "bg-ok-50 text-ok-700",
    label: "Rendez-vous confirmé",
  },
  rappel_rdv: {
    icon: CalendarClock,
    circle: "bg-warn-50 text-warn-700",
    label: "Rappel de rendez-vous",
  },
  annulation_rdv: {
    icon: CalendarX,
    circle: "bg-page text-ink-500",
    label: "Rendez-vous annulé",
  },
};

const FALLBACK_TYPE = {
  icon: Droplet,
  circle: "bg-page text-ink-500",
  label: "Notification",
};

export default function NotificationItem({
  notification,
  onMarkRead,
  busy = false,
}) {
  const {
    type,
    message,
    blood_request: need,
    appointment,
    read_at: readAt,
    created_at: createdAt,
  } = notification;

  const unread = readAt === null;
  const config = TYPES[type] ?? FALLBACK_TYPE;
  const Icon = config.icon;
  const quantity = need?.quantity;

  const canReserve =
    type === "alerte_besoin" &&
    need?.status === "ouverte" &&
    Boolean(need?.id);

  const canShare = type === "relais_besoin";

  const handleShare = async () => {
    const details = need
      ? [
          `Groupe sanguin : ${need.blood_group ?? "Non précisé"}`,
          quantity
            ? `Quantité : ${quantity} ${quantity > 1 ? "poches" : "poche"}`
            : null,
          need.center?.name ? `Centre : ${need.center.name}` : null,
        ]
          .filter(Boolean)
          .join("\n")
      : "";

    const shareText = [message, details]
      .filter(Boolean)
      .join("\n\n");

    try {
      if (navigator.share) {
        await navigator.share({
          title: "Besoin de sang - BloodLink",
          text: shareText,
        });
        return;
      }

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
        toast.success("Message copié. Vous pouvez le partager.");
        return;
      }

      toast.error("Le partage n'est pas disponible sur cet appareil.");
    } catch (error) {
      if (error?.name !== "AbortError") {
        toast.error("Impossible de partager ce message.");
      }
    }
  };

  return (
    <Card
      as="article"
      aria-label={`${config.label}${unread ? ", non lue" : ""}`}
      className="relative overflow-hidden"
    >
      {/* Indicateur de notification non lue */}
      {unread && (
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-1 bg-blood-600"
        />
      )}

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
              {unread && (
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-blood-600"
                />
              )}
              {config.label}
            </p>

            <p className="text-xs text-ink-500">
              {formatDayTime(createdAt)}
            </p>
          </div>

          <p
            className={`text-sm ${
              unread ? "text-ink-900" : "text-ink-500"
            }`}
          >
            {message}
          </p>

          {/* Besoin de sang lié à la notification */}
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

              {need.status !== "ouverte" && (
                <StatusChip status={need.status} />
              )}
            </div>
          )}

          {/* Rendez-vous lié */}
          {appointment && (
            <p className="flex flex-wrap items-center gap-2 text-sm text-ink-500">
              Rendez-vous :
              <StatusChip status={appointment.status} />
              <span>
                · réservé le {formatDayTime(appointment.reserved_at)}
              </span>
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2">
            {/* Réservation uniquement pour les alertes classiques */}
            {canReserve && (
              <Link
                to={`/donneur/reserver?besoin=${need.id}`}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-blood-600 hover:bg-blood-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600"
              >
                Réserver un créneau
              </Link>
            )}

            {/* Relais : partager, sans possibilité de réserver */}
            {canShare && (
              <Button
                variant="secondary"
                size="sm"
                icon={Share2}
                onClick={handleShare}
              >
                Partager
              </Button>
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