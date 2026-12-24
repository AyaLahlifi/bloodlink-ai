import { useState } from "react";
import { CalendarCheck, CalendarClock, MapPin, Megaphone, RefreshCw } from "lucide-react";
import { bookAppointment } from "../../api/appointments";
import { errorMessage } from "../../api/client";
import { formatDayTime, formatTime } from "../../lib/format";
import BloodGroupPill from "../ui/BloodGroupPill";
import Button from "../ui/Button";
import Modal from "../ui/Modal";
import UrgencyBadge from "../ui/UrgencyBadge";

// « mercredi 10 décembre »
const LONG_DATE = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

/**
 * Tous les messages d'une erreur 422 de Laravel, quel que soit le champ concerné
 * (slot_id, blood_request_id ou tout autre champ ajouté plus tard).
 * Sans détail par champ : le « message » général de Laravel, puis le message de client.js.
 */
function refusalMessages(error) {
  const data = error.response?.data ?? {};
  const fromFields = Object.values(data.errors ?? {})
    .flat()
    .filter((message) => typeof message === "string" && message.trim() !== "");
  const unique = [...new Set(fromFields)];

  if (unique.length > 0) return unique;
  if (typeof data.message === "string" && data.message.trim() !== "") return [data.message];
  return [errorMessage(error)];
}

/**
 * Confirmation avant de réserver un créneau (US6, D78) — POST /appointments.
 * - slot : le créneau choisi dans SlotList, ou null quand la fenêtre est fermée
 * - need : la demande liée (facultatif) → envoyée comme blood_request_id
 * - onClose() : toute fermeture
 * - onBooked(appointment) : 201 → reçoit le rendez-vous renvoyé par Laravel
 * - onRefreshSlots() : après une 422 (complet, passé, déjà réservé…) → la page recharge les créneaux
 * Pendant l'envoi : bouton désactivé (pas de double clic) et fermeture bloquée (closeDisabled).
 * La page lui donne une key par créneau : l'erreur repart à zéro à chaque ouverture.
 */
export default function ConfirmBookingModal({ slot, need = null, onClose, onBooked, onRefreshSlots }) {
  const [submitting, setSubmitting] = useState(false);
  // { messages, refused } : refused = true pour une 422 (réessayer à l'identique échouerait)
  const [failure, setFailure] = useState(null);

  async function handleConfirm() {
    if (submitting || !slot) return; // protection supplémentaire contre le double clic
    setSubmitting(true);
    setFailure(null);
    try {
      const appointment = await bookAppointment({
        slot_id: slot.id,
        ...(need ? { blood_request_id: need.id } : {}),
      });
      onBooked(appointment);
      onClose();
    } catch (error) {
      if (error.response?.status === 422) {
        // Refus de Laravel : créneau complet ou passé, non éligible, rendez-vous déjà prévu, demande close…
        setFailure({ messages: refusalMessages(error), refused: true });
      } else {
        // Réseau, 500… : on peut réessayer la même réservation
        setFailure({ messages: [errorMessage(error)], refused: false });
      }
    } finally {
      setSubmitting(false);
    }
  }

  const handleRefresh = () => {
    onRefreshSlots();
    onClose();
  };

  const start = slot?.starts_at ? new Date(slot.starts_at) : null;
  const validStart = start && !Number.isNaN(start.getTime());

  return (
    <Modal
      open={slot !== null}
      onClose={onClose}
      closeDisabled={submitting}
      title="Confirmer la réservation"
      footer={
        failure?.refused ? (
          <>
            <Button variant="secondary" onClick={onClose}>
              Fermer
            </Button>
            <Button icon={RefreshCw} onClick={handleRefresh}>
              Actualiser les créneaux
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Annuler
            </Button>
            <Button icon={CalendarCheck} onClick={handleConfirm} disabled={submitting}>
              {submitting ? "Réservation…" : failure ? "Réessayer" : "Confirmer la réservation"}
            </Button>
          </>
        )
      }
    >
      {slot && (
        <div className="space-y-4 text-sm">
          {/* Le créneau */}
          <div className="space-y-2 rounded-lg bg-page px-4 py-3">
            <p className="flex items-center gap-2 font-semibold text-ink-900 first-letter:uppercase">
              <CalendarClock aria-hidden="true" className="size-4 shrink-0 text-blood-600" />
              <span>
                {validStart ? LONG_DATE.format(start) : "Date inconnue"} ·{" "}
                {formatTime(slot.starts_at)} – {formatTime(slot.ends_at)}
              </span>
            </p>
            {slot.center && (
              <p className="flex items-start gap-2 text-ink-900">
                <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-500" />
                <span>
                  {slot.center.name}
                  {(slot.center.address || slot.center.city) && (
                    <span className="block text-ink-500">
                      {[slot.center.address, slot.center.city].filter(Boolean).join(" · ")}
                    </span>
                  )}
                </span>
              </p>
            )}
            {slot.campaign && (
              <p className="flex items-start gap-2 text-ink-900">
                <Megaphone aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-500" />
                <span>
                  {slot.campaign.title}
                  {slot.campaign.location && (
                    <span className="block text-ink-500">{slot.campaign.location}</span>
                  )}
                </span>
              </p>
            )}
          </div>

          {/* La demande liée (réservation depuis un besoin ou une alerte) */}
          {need && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-ink-500">Pour la demande</span>
              <BloodGroupPill group={need.blood_group} />
              <UrgencyBadge urgency={need.urgency} />
              {need.deadline_at && (
                <span className="text-ink-500">avant le {formatDayTime(need.deadline_at)}</span>
              )}
            </div>
          )}

          <p className="text-ink-500">
            Votre rendez-vous sera enregistré « En attente », jusqu'à sa confirmation par le centre.
            Votre aptitude au don est toujours vérifiée sur place.
          </p>

          {/* Erreur : tous les messages de Laravel (ou un message compréhensible à défaut) */}
          {failure && (
            <div role="alert" className="space-y-1 rounded-lg bg-blood-50 px-3 py-2 text-blood-600">
              {failure.messages.length === 1 ? (
                <p>{failure.messages[0]}</p>
              ) : (
                <ul className="list-disc space-y-0.5 pl-5">
                  {failure.messages.map((message) => (
                    <li key={message}>{message}</li>
                  ))}
                </ul>
              )}
              {failure.refused && (
                <p className="text-ink-500">Actualisez la liste pour choisir un autre créneau.</p>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}