
import { motion, useReducedMotion } from "motion/react";

// Le parent lance ses enfants l'un après l'autre (50 ms d'écart)
const container = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.05 } },
};

// Chaque enfant : fondu + légère montée
const item = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.3,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

/**
 * Fait apparaître ses StaggerItem en cascade.
 */
export default function Stagger({ className = "", children }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      variants={container}
      initial={reduceMotion ? false : "hidden"}
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Un élément de la liste animée. */
export function StaggerItem({ className = "", children }) {
  return (
    <motion.div variants={item} className={className}>
      {children}
    </motion.div>
  );
}
