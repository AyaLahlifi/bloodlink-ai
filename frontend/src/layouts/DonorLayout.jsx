import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { getMyNotifications } from "../api/donor";
import DonorNavbar from "../components/layout/DonorNavbar";
import Footer from "../components/layout/Footer";
import PageTransition from "../components/motion/PageTransition";

/**
 * Cadre de l'espace donneur (décisions D2 et D11, pas de maquette).
 * Barre du donneur en haut, page au milieu, même pied de page que les pages publiques.
 * Les marges du contenu sont alignées sur celles de la barre (20 px sur mobile, 72 px en desktop).
 * Pas de <main> ici : chaque page a déjà le sien.
 * US5 : charge une fois meta.unread_count (badge « Notifications ») ; la page Notifications
 * le met à jour via le contexte de l'Outlet (setUnreadCount). En cas d'échec : pas de badge.
 */
export default function DonorLayout() {
  const [unreadCount, setUnreadCount] = useState(null);

  useEffect(() => {
    let active = true;

    getMyNotifications(1)
      .then((response) => {
        if (active) setUnreadCount(response.meta?.unread_count ?? null);
      })
      .catch(() => {
        // Badge simplement absent : la page Notifications affiche sa propre erreur
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <DonorNavbar badges={{ "/donneur/notifications": unreadCount }} />
      <div className="flex-1 px-5 pt-6 pb-6 lg:px-18 lg:pt-7 lg:pb-7">
        <PageTransition>
          <Outlet context={{ setUnreadCount }} />
        </PageTransition>
      </div>
      <Footer />
    </div>
  );
}