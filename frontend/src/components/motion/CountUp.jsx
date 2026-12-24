
import { useEffect } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";

// Format français avec une espace visible entre les milliers
const formatter = new Intl.NumberFormat("fr-FR", {
  useGrouping: "always",
});

const formatNumber = (value) =>
  formatter.format(value).replace(/\u202f/g, "\u00a0");

/**
 * Nombre qui compte jusqu'à sa valeur (800 ms par défaut).
 * value : le nombre final.
 * Sans animation si l'utilisateur a demandé à réduire les animations.
 */
export default function CountUp({ value, duration = 0.8 }) {
  const reduceMotion = useReducedMotion();
  const count = useMotionValue(reduceMotion ? value : 0);
  const text = useTransform(count, (latest) =>
    formatNumber(Math.round(latest))
  );

  useEffect(() => {
    if (reduceMotion) {
      count.set(value);
      return;
    }

    const controls = animate(count, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
    });

    return () => controls.stop();
  }, [value, duration, reduceMotion, count]);

  return (
    <>
      <motion.span aria-hidden="true">{text}</motion.span>
      <span className="sr-only">{formatNumber(value)}</span>
    </>
  );
}
