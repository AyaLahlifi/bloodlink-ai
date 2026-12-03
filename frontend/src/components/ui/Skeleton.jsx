
/**
 * Bloc gris animé affiché pendant un chargement (à la place d'un spinner).
 * className : la taille du bloc (ex. "h-4 w-32", "size-14")
 * rounded : la forme des coins ("rounded-lg" par défaut, "rounded-full" pour un rond)
 *
 * Le bloc est caché aux lecteurs d'écran : c'est la page qui annonce « Chargement… ».
 */
export default function Skeleton({ rounded = "rounded-lg", className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`bg-line motion-safe:animate-pulse ${rounded} ${className}`}
    />
  );
}
