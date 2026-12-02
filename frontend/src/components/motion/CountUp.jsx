import { useEffect } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";

// Même format que StatCard : séparateur de milliers français dans tous les navigateurs
const formatter = new Intl.NumberFormat("fr-FR", { useGrouping: "always" });

/**
 * Nombre qui compte jusqu'à sa valeur (800 ms par défaut, FRONTEND.md).
 * value : le nombre final (ex. 182)
 * Si la valeur change plus tard, compte depuis la valeur affichée vers la nouvelle.
 * Sans animation si l'utilisateur a demandé à réduire les animations.
 * N'ajoute aucun style : la taille et la couleur viennent du parent (ex. StatCard).
 */
export default function CountUp({ value, duration = 0.8 }) {
  const reduceMotion = useReducedMotion();
  const count = useMotionValue(reduceMotion ? value : 0);
  const text = useTransform(count, (latest) => formatter.format(Math.round(latest)));

  useEffect(() => {
    if (reduceMotion) {
      count.set(value);
      return;
    }
    // Même courbe que --ease-out-soft dans index.css
    const controls = animate(count, value, { duration, ease: [0.22, 1, 0.36, 1] });
    return () => controls.stop();
  }, [value, duration, reduceMotion, count]);

  return (
    <>
      <motion.span aria-hidden="true">{text}</motion.span>
      <span className="sr-only">{formatter.format(value)}</span>
    </>
  );
}