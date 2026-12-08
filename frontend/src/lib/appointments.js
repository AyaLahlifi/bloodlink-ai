
// Règles d'affichage des rendez-vous du donneur (US6),
// partagées par « Mes rendez-vous » et la page de réservation (D77).

/** Statuts qui occupent une place : en attente ou confirmé. */
export const ACTIVE_APPOINTMENT_STATUSES = ["en_attente", "confirme"];

/**
 * Un rendez-vous est à venir si son créneau commence dans le futur
 * et si son statut est encore actif.
 *
 * slot.starts_at est en UTC (« ...Z »).
 */
export function isUpcomingAppointment(appointment, now = new Date()) {
  const start = new Date(appointment?.slot?.starts_at);

  return (
    !Number.isNaN(start.getTime()) &&
    start > now &&
    ACTIVE_APPOINTMENT_STATUSES.includes(appointment.status)
  );
}
