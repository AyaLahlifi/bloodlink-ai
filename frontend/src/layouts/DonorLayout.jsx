import { useCallback, useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { getMyNotifications } from "../api/donor";
import DonorNavbar from "../components/layout/DonorNavbar";
import Footer from "../components/layout/Footer";
import PageTransition from "../components/motion/PageTransition";

// Rafraîchissement du badge « Notifications » quand l'onglet est visible
const REFRESH_MS = 60_000;

/**
 * Cadre de l'espace donneur (décisions D2 et D11, pas de maquette).
 * Barre du donneur en haut, page au milieu, même pied de page que les pages publiques.
 * Les marges du contenu sont alignées sur celles de la barre (20 px sur mobile, 72 px en desktop).
 * Pas de <main> ici : chaque page a déjà le sien.
 * US5 : badge « Notifications » = meta.unread_count de GET /my/notifications.
 * C1 : rechargé à chaque changement de page, toutes les 60 s (onglet visible) et au retour sur l'onglet,
 * pour voir les notifications créées entre-temps (ex. RDV confirmé ou annulé par le centre).
 * La page Notifications le met aussi à jour via le contexte de l'Outlet (setUnreadCount).
 * En cas d'échec : on garde le dernier nombre connu (aucun badge si aucun chargement n'a réussi).
 */
export default function DonorLayout() {
  const { pathname } = useLocation();
  const [unreadCount, setUnreadCount] = useState(null);
  // Numéro de la dernière demande : seule la plus récente peut modifier le badge
  const requestId = useRef(0);

  const refreshUnread = useCallback(() => {
    requestId.current += 1;
    const id = requestId.current;

    getMyNotifications(1)
      .then((response) => {
        if (id === requestId.current) setUnreadCount(response.meta?.unread_count ?? null);
      })
      .catch(() => {
        // Badge inchangé : la page Notifications affiche sa propre erreur
      });
  }, []);

  // Mise à jour par la page Notifications : invalide les réponses plus anciennes encore en cours
  const setUnreadFromPage = useCallback((value) => {
    requestId.current += 1;
    setUnreadCount(value);
  }, []);

  // 1. À l'ouverture de l'espace donneur et à chaque changement de page
  useEffect(() => {
    refreshUnread();
  }, [pathname, refreshUnread]);

  // 2. Toutes les 60 s si l'onglet est visible, et 3. au retour sur l'onglet
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) refreshUnread();
    }, REFRESH_MS);

    const handleVisibility = () => {
      if (!document.hidden) refreshUnread();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [refreshUnread]);

  return (
    <div className="flex min-h-screen flex-col">
      <DonorNavbar badges={{ "/donneur/notifications": unreadCount }} />
      <div className="flex-1 px-5 pt-6 pb-6 lg:px-18 lg:pt-7 lg:pb-7">
        <PageTransition>
          <Outlet context={{ setUnreadCount: setUnreadFromPage }} />
        </PageTransition>
      </div>
      <Footer />
    </div>
  );
}