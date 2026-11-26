import client from "./client";

// Espace donneur. Les autres routes (/my/notifications, /appointments…) arrivent avec US5 et US6.

/** → { eligible, next_possible_date, last_donation_at } */
export const getMyEligibility = () =>
  client.get("/my/eligibility").then((response) => response.data);
