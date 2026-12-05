import { Outlet } from "react-router-dom";
import DonorNavbar from "../components/layout/DonorNavbar";
import Footer from "../components/layout/Footer";
import PageTransition from "../components/motion/PageTransition";

/**
 * Cadre de l'espace donneur (décisions D2 et D11, pas de maquette).
 * Barre du donneur en haut, page au milieu, même pied de page que les pages publiques.
 * Les marges du contenu sont alignées sur celles de la barre (20 px sur mobile, 72 px en desktop).
 * Pas de <main> ici : chaque page a déjà le sien.
 */
export default function DonorLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <DonorNavbar />
      <div className="flex-1 px-5 pt-6 pb-6 lg:px-18 lg:pt-7 lg:pb-7">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </div>
      <Footer />
    </div>
  );
}