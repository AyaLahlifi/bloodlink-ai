import client from "./client";

// Auth et profil (docs/API.md). Chaque fonction renvoie directement les données JSON.

/** → { token, user } */
export const login = (email, password) =>
  client.post("/login", { email, password }).then((response) => response.data);

/** data : { name, email, password, password_confirmation, phone, city, blood_group, sex, birth_date } → { token, user } */
export const register = (data) =>
  client.post("/register", data).then((response) => response.data);

/** → user (avec donor_profile si donneur, center si responsable ou personnel) */
export const fetchMe = () =>
  client.get("/me").then((response) => response.data);

/** data : { name?, phone?, city?, blood_group?, sex?, birth_date?, availability?, alerts_enabled? } → user */
export const updateMe = (data) =>
  client.put("/me", data).then((response) => response.data);

export const logout = () => client.post("/logout");
export const fetchCities = () => client.get("/cities").then((response) => response.data);
