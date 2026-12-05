
import { Route, Routes } from "react-router-dom";
import AdminLayout from "../layouts/AdminLayout";
import DonorLayout from "../layouts/DonorLayout";
import ManagerLayout from "../layouts/ManagerLayout";
import PublicLayout from "../layouts/PublicLayout";
import { STAFF_NAV } from "../lib/navigation";
import { ROLES } from "../lib/roles";
import DevUi from "../pages/dev/DevUi";
import Placeholder from "../pages/Placeholder";
import Home from "../pages/public/Home";
import Login from "../pages/public/Login";
import ProtectedRoute, { GuestRoute } from "./ProtectedRoute";

/**
 * Toutes les URL de l'application.
 * Les pages « Placeholder » sont à remplacer une par une par les vraies pages (docs/FRONTEND.md).
 */
export default function AppRouter() {
  return (
    <Routes>
      {/* Pages publiques : barre de navigation + pied de page */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />

        {/* Visiteurs seulement */}
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Placeholder title="Inscription" />} />
        </Route>
      </Route>

      {/* Donneur : barre du donneur + pied de page (D2, D11, D13) */}
      <Route element={<ProtectedRoute roles={[ROLES.donor]} />}>
        <Route element={<DonorLayout />}>
          <Route path="/donneur" element={<Placeholder title="Espace donneur" />} />
        </Route>
      </Route>

      {/* Responsable de centre : Sidebar + Topbar + barre d'onglets mobile */}
      <Route element={<ProtectedRoute roles={[ROLES.manager]} />}>
        <Route element={<ManagerLayout />}>
          <Route path="/responsable" element={<Placeholder title="Tableau de bord" />} />
          <Route path="/responsable/stocks" element={<Placeholder title="Gestion des stocks" />} />
          <Route path="/responsable/demandes" element={<Placeholder title="Demandes urgentes" />} />
          <Route path="/responsable/rendez-vous" element={<Placeholder title="Rendez-vous" />} />
          <Route path="/responsable/previsions" element={<Placeholder title="Prévisions IA" />} />
          <Route path="/responsable/parametres" element={<Placeholder title="Paramètres" />} />
        </Route>
      </Route>

      {/* Personnel médical : même cadre que le responsable, liens du personnel, sans titre */}
      <Route element={<ProtectedRoute roles={[ROLES.staff]} />}>
        <Route element={<ManagerLayout items={STAFF_NAV} sectionTitle={null} />}>
          <Route path="/personnel" element={<Placeholder title="Espace personnel médical" />} />
        </Route>
      </Route>

      {/* Admin : cadre dédié, sans titre de section */}
      <Route element={<ProtectedRoute roles={[ROLES.admin]} />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<Placeholder title="Gestion des comptes" />} />
        </Route>
      </Route>

      {/* Vitrine des composants : seulement pendant le développement */}
      {import.meta.env.DEV && <Route path="/dev/ui" element={<DevUi />} />}

      <Route path="*" element={<Placeholder title="Page introuvable" />} />
    </Routes>
  );
}
