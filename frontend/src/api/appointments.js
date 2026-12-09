
import client from "./client";

// ==============================
// US6 : Rendez-vous côté donneur
// ==============================

// Récupérer les créneaux disponibles
export const getSlots = (filters = {}) =>
  client.get("/slots", { params: filters }).then((response) => response.data);

// Récupérer les rendez-vous du donneur connecté
export const getMyAppointments = () =>
  client.get("/my/appointments").then((response) => response.data);

// Réserver un rendez-vous
export const bookAppointment = (data) =>
  client.post("/appointments", data).then((response) => response.data);

// Annuler un rendez-vous côté donneur
export const cancelAppointment = (id) =>
  client.patch(`/appointments/${id}/cancel`).then((response) => response.data);

// ==============================
// US7 : Rendez-vous côté centre
// ==============================

// Récupérer les rendez-vous du centre pour une date donnée
// date : "AAAA-MM-JJ" (facultatif)
export const getCenterAppointments = (date) =>
  client
    .get("/appointments", { params: date ? { date } : {} })
    .then((response) => response.data);

// Modifier le statut d'un rendez-vous côté centre
// status : "confirme" ou "annule"
export const updateAppointmentStatus = (id, status) =>
  client
    .patch(`/appointments/${id}`, { status })
    .then((response) => response.data);
