import client from "./client";

// Campagnes de collecte (US2) : route publique, sans connexion.

/**
 * Campagnes en cours ou à venir, triées par date de début (tableau direct, non paginé).
 * → [{ id, title, location, starts_on: "AAAA-MM-JJ", ends_on: "AAAA-MM-JJ",
 *      center: { id, name, city } }]
 */
export const getCampaigns = () =>
  client.get("/campaigns").then((response) => response.data);

/**
 * Responsable (T4 : choix facultatif de la campagne d'un créneau ; T6 : page Campagnes).
 * Toutes les campagnes de SON centre (passées comprises), les plus récentes d'abord, tableau non paginé.
 * → [{ id, title, location, starts_on: "AAAA-MM-JJ", ends_on: "AAAA-MM-JJ", slots_count }] (sans center)
 * ⚠️ Différent de getCampaigns() (GET /campaigns), la route publique.
 */
export const getCenterCampaigns = () =>
  client.get("/center/campaigns").then((response) => response.data);

/**
 * Responsable (T6). Le centre n'est jamais envoyé : Laravel le prend du compte connecté.
 * data : { title (150 max), location (200 max), starts_on: "AAAA-MM-JJ", ends_on: "AAAA-MM-JJ" }
 * Règles Laravel : starts_on ≥ aujourd'hui ; ends_on ≥ starts_on.
 * → 201 + { id, title, location, starts_on, ends_on, slots_count }
 */
export const createCampaign = (data) =>
  client.post("/campaigns", data).then((response) => response.data);

/**
 * Responsable (T6). Mêmes champs, tous obligatoires, et mêmes règles que createCampaign
 * (starts_on ≥ aujourd'hui, y compris en modification).
 * → campagne mise à jour. 422 (errors.starts_on) si des créneaux de la campagne sortiraient
 * des nouvelles dates ; 403 si la campagne appartient à un autre centre.
 */
export const updateCampaign = (id, data) =>
  client.patch(`/campaigns/${id}`, data).then((response) => response.data);

/**
 * Responsable (T6). → 204. Les créneaux de la campagne sont conservés (sans campagne).
 * 403 si la campagne appartient à un autre centre.
 */
export const deleteCampaign = (id) => client.delete(`/campaigns/${id}`);