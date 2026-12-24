import client from "./client";

// Besoins en sang (US2, US4, US12).

/** filters : { city?, blood_group?, center_id? } → liste des demandes ouvertes, les plus urgentes d'abord */
export const getNeeds = (filters = {}) =>
  client.get("/needs", { params: filters }).then((response) => response.data);

/** Responsable. data : { blood_group, quantity, urgency: '24h' | '48h' | '72h', deadline_at?, city?, message? } */
export const createNeed = (data) =>
  client.post("/needs", data).then((response) => response.data);

/** Responsable. status : 'satisfaite' | 'annulee' */
export const closeNeed = (id, status) =>
  client.patch(`/needs/${id}`, { status }).then((response) => response.data);

/** Responsable. params : { blood_group, city?, urgency? | deadline_at? } → nombre de donneurs qui seront alertés */
export const countEligibleDonors = (params) =>
  client
    .get("/needs/eligible-donors/count", { params })
    .then((response) => response.data.count);
