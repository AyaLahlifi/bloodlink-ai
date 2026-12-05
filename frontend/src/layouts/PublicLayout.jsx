
import { Outlet } from "react-router-dom";
import Footer from "../components/layout/Footer";
import PublicNavbar from "../components/layout/PublicNavbar";
import PageTransition from "../components/motion/PageTransition";

/**
 * Cadre des pages publiques (accueil, connexion, inscription) :
 * barre en haut, page au milieu, pied de page en bas.
 * Seul le contenu de la page s'anime.
 */
export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNavbar />
      <div className="flex-1">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </div>
      <Footer />
    </div>
  );
}
