
export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i;

export const PHONE_PATTERN = /^(?:\+212|00212|0)[5-7]\d{8}$/;

export const PHONE_PLACEHOLDER = "06 12 34 56 78";

export const compactPhone = (value = "") =>
  String(value ?? "").replace(/[\s.\-()]/g, "");

export const isValidEmail = (value = "") =>
  EMAIL_PATTERN.test(String(value ?? "").trim());

export const isValidMoroccanPhone = (value = "") =>
  PHONE_PATTERN.test(compactPhone(value));

export function changedFields(values, initial = {}) {
  const changes = {};

  for (const [field, value] of Object.entries(values)) {
    const next = typeof value === "string" ? value.trim() : value;
    const previous = initial[field];
    const before =
      typeof previous === "string" ? previous.trim() : (previous ?? "");

    if (next !== before) changes[field] = next;
  }

  return changes;
}
export const NAME_PATTERN = /^[\p{L}\s'’-]+$/u;

export function nameError(value = "") {
  const name = String(value ?? "").trim().replace(/\s+/gu, " ");

  if (!name) return "Le nom complet est obligatoire.";
  if ([...name].length < 2) return "Le nom doit contenir au moins 2 lettres.";
  if ([...name].length > 255) return "255 caractères maximum.";
  if (!NAME_PATTERN.test(name)) {
    return "Lettres, espaces, apostrophes et tirets uniquement.";
  }

  return null;
}