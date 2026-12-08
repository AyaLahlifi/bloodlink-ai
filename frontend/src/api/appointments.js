import client from "./client";

// Créneaux et rendez-vous du donneur (US6). Voir docs/API.md, section « Donneur ».

/**
 * filters : { center_id?, blood_request_id? }
 * → créneaux à venir (14 jours, ou jusqu'à la date limite de la demande), triés par date :
 *   [{ id, starts_at, ends_at, capacity, remaining, center: { id, name, city, address }, campaign }]
 * Les créneaux complets sont renvoyés avec remaining = 0.
 */
export const getSlots = (filters = {}) =>
  client.get("/slots", { params: filters }).then((response) => response.data);

/** → tous ses rendez-vous, du plus récent au plus ancien : [{ id, status, reserved_at, can_cancel, slot, blood_request }] */
export const getMyAppointments = () =>
  client.get("/my/appointments").then((response) => response.data);

/**
 * data : { slot_id, blood_request_id? } → le rendez-vous créé (statut « en_attente »).
 * 422 avec un message si : créneau passé ou complet, non éligible, rendez-vous déjà prévu, demande close…
 */
export const bookAppointment = (data) =>
  client.post("/appointments", data).then((response) => response.data);

/** → le rendez-vous annulé (statut « annule »). 404 si ce n'est pas le sien, 422 s'il ne peut plus être annulé. */
export const cancelAppointment = (id) =>
  client.patch(`/appointments/${id}/cancel`).then((response) => response.data);