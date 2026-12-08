import client from "./client";

// Espace donneur. Les autres routes (/my/notifications, /appointments…) arrivent avec US5 et US6.

/** → { eligible, next_possible_date, last_donation_at } */
export const getMyEligibility = () =>
  client.get("/my/eligibility").then((response) => response.data);

/** Notifications du donneur (US5). */
export const getMyNotifications = (page = 1) =>
  client.get("/my/notifications", { params: { page } }).then((response) => response.data);

export const markNotificationRead = (id) =>
  client.patch(`/my/notifications/${id}/read`);

export const markAllNotificationsRead = () =>
  client.patch("/my/notifications/read-all");
