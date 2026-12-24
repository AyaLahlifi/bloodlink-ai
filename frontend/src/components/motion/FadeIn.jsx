
import { motion, useReducedMotion } from "motion/react";

/**
 * Fait apparaître son contenu en fondu,
 * avec une légère montée (8 px, 250 ms).
 *
 * delay : retard en secondes avant de commencer.
 * Sans animation si l'utilisateur a demandé
 * à réduire les animations.
 */
export default function FadeIn({ delay = 0, className = "", children }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
