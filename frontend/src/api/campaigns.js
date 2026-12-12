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