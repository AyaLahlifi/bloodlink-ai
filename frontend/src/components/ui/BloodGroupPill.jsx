// Les deux formes de la maquette
const SIZES = {
  md: "min-w-11 rounded-full px-3 py-1 text-sm", // ovale : tableau des stocks
  lg: "size-12 rounded-full text-base", // rond : cartes de besoin
};

/**
 * Pastille rouge du groupe sanguin.
 * group : la valeur envoyée par Laravel ("O+", "O-", "AB+"…)
 * size : "md" (ovale, tableaux) | "lg" (rond, cartes)
 */
export default function BloodGroupPill({ group, size = "md", className = "" }) {
  // Laravel envoie un tiret "-" ; on affiche un vrai signe moins "−" comme dans Figma
  const display = group.replace("-", "−");

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center bg-blood-600 font-bold text-white ${SIZES[size]} ${className}`}
    >
      <span className="sr-only">Groupe sanguin </span>
      {display}
    </span>
  );
}