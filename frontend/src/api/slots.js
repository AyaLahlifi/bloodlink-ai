import client from "./client";

// Créneaux du centre du responsable connecté (T3 côté Laravel, T4 côté écran).
// Le centre n'est jamais envoyé : Laravel le prend du compte connecté.
// Dates envoyées au format « AAAA-MM-JJ HH:MM:00 » (ex. « 2026-12-18 09:00:00 »).

/**
 * Créneaux À VENIR du centre, triés par date (tableau non paginé).
 * → [{ id, starts_at, ends_at, capacity, remaining, campaign: { id, title, location } | null }]
 * Places prises = capacity - remaining.
 */
export const getCenterSlots = () =>
  client.get("/center/slots").then((response) => response.data);

/**
 * data : { starts_at, ends_at, capacity (1 à 50), campaign_id? }
 * Règles Laravel : début dans le futur ; fin après le début, le même jour ; campagne du même centre
 * et créneau pendant ses dates. → 201 + créneau (même format que getCenterSlots)
 * 422 : errors.starts_at / ends_at / capacity / campaign_id
 */
export const createSlot = (data) =>
  client.post("/slots", data).then((response) => response.data);

/**
 * Mêmes champs et mêmes règles que createSlot : starts_at, ends_at et capacity sont OBLIGATOIRES
 * (le contrôleur réutilise la validation de la création), campaign_id facultatif (null = sans campagne).
 * → créneau mis à jour. 422 (errors.capacity) si la capacité devient plus petite que le nombre
 * de rendez-vous déjà pris ; 403 si le créneau appartient à un autre centre.
 */
export const updateSlot = (id, data) =>
  client.patch(`/slots/${id}`, data).then((response) => response.data);

/** → 204. 422 (errors.slot) si le créneau a des rendez-vous actifs ; 403 si autre centre. */
export const deleteSlot = (id) => client.delete(`/slots/${id}`);