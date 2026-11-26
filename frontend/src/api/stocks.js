import client from "./client";

// Stocks du centre du responsable connecté (US3).

/** → [{ id, blood_group, quantity, threshold, level: 'suffisant' | 'faible' | 'critique', updated_at }] */
export const getStocks = () =>
  client.get("/stocks").then((response) => response.data);

/** data : { quantity, threshold? } → stock */
export const updateStock = (id, data) =>
  client.put(`/stocks/${id}`, data).then((response) => response.data);
