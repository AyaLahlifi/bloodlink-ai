
import { motion, useReducedMotion } from "motion/react";

// Apparence de chaque variante (couleurs du design system uniquement)
const VARIANTS = {
  // D25 : halo rouge discret au repos, plus visible au survol
  primary:
    "bg-blood-600 text-white shadow-sm shadow-blood-600/20 hover:bg-blood-800 enabled:hover:shadow-lg enabled:hover:shadow-blood-600/30 enabled:active:shadow-sm disabled:shadow-none",
  secondary: "border border-line bg-white text-ink-900 hover:bg-page enabled:hover:shadow-md",
  ghost: "text-blood-600 hover:bg-blood-50",
};

const SIZES = {
  sm: "px-3 py-2 text-sm",
  md: "px-3 py-3 text-sm",
};

/**
 * Bouton de l'application.
 * variant : "primary" (rouge, action principale) | "secondary" (blanc bordé) | "ghost" (lien rouge)
 * icon : une icône lucide-react (ex. Heart), affichée avant le texte
 * loading : désactive le bouton et affiche « Chargement… »
 */
export default function Button({
  variant = "primary",
  size = "md",
  icon: Icon,
  loading = false,
  disabled = false,
  className = "",
  children,
  ...props
}) {
  const reduceMotion = useReducedMotion();
  const inactive = disabled || loading;
  const animate = !reduceMotion && !inactive;

  return (
    <motion.button
      type="button"
      whileHover={animate ? { y: -2 } : undefined}
      whileTap={animate ? { scale: 0.97 } : undefined}
      transition={{ duration: 0.15 }}
      disabled={inactive}
      aria-busy={loading}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-[color,background-color,box-shadow] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {Icon && <Icon size={18} aria-hidden="true" />}
      {loading ? "Chargement…" : children}
    </motion.button>
  );
}
