
import { useLocation } from "react-router-dom";
import FadeIn from "./FadeIn";

/**
 * Animation de changement de page (FRONTEND.md : fondu + montée de 8 px, 250 ms).
 * À placer autour de <Outlet /> dans un layout : seul le contenu de la page s'anime,
 * la navigation autour reste immobile.
 * Pas d'animation de sortie : la nouvelle page n'attend jamais la fin de l'ancienne.
 * Réutilise FadeIn (même effet, et coupé si l'utilisateur a demandé moins d'animations).
 */
export default function PageTransition({ children }) {
  const { pathname } = useLocation();

  return <FadeIn key={pathname}>{children}</FadeIn>;
}
