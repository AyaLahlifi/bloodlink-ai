
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 64;

export function passwordStrength(password = "") {
  const pw = typeof password === "string" ? password : "";
  const length = [...pw].length;

  const checks = {
    length: length >= PASSWORD_MIN && length <= PASSWORD_MAX,
    lower: /\p{Ll}/u.test(pw),
    upper: /\p{Lu}/u.test(pw),
    digit: /\d/.test(pw),
    symbol: /[^\p{L}\d\s]/u.test(pw),
  };

  const met = Object.values(checks).filter(Boolean).length;

  let level = "faible";
  if (met === 5) {
    level = length >= 12 ? "fort" : "moyen";
  }

  return { checks, met, level, valid: met === 5 };
}
