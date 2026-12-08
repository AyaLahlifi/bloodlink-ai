// Taille du rond et du texte
const SIZES = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-14 text-lg",
};

/** « Sofia Bennani » → « SB » ; « Admin » → « A ». */
function initialsOf(name = "") {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return `${first}${last}`.toUpperCase();
}

/**
 * Rond avec les initiales d'un compte (page Admin), même style que l'avatar de la topbar.
 * Décoratif : le nom est toujours écrit à côté, donc caché aux lecteurs d'écran.
 * - name : le nom renvoyé par Laravel
 * - size : "sm" | "md" (par défaut) | "lg"
 */
export default function UserAvatar({ name, size = "md", className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-blood-50 font-semibold text-blood-600 ${SIZES[size] ?? SIZES.md} ${className}`}
    >
      {initialsOf(name)}
    </span>
  );
}