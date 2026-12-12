import client from "./client";

// Centres de transfusion (T1 : liste ; T8 : ajout par l'admin).

/** Tout utilisateur connecté. → [{ id, name, city }] */
export const getCenters = () =>
  client.get("/centers").then((response) => response.data);