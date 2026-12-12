
import { Route, Routes } from "react-router-dom";

import AdminLayout from "../layouts/AdminLayout";
import DonorLayout from "../layouts/DonorLayout";
import ManagerLayout from "../layouts/ManagerLayout";
import PublicLayout from "../layouts/PublicLayout";

import { STAFF_NAV } from "../lib/navigation";
import { ROLES } from "../lib/roles";

import Users from "../pages/admin/Users";
import DevUi from "../pages/dev/DevUi";

import BookAppointment from "../pages/donor/BookAppointment";
import DonorHome from "../pages/donor/DonorHome";
import DonorProfile from "../pages/donor/DonorProfile";
import MyAppointments from "../pages/donor/MyAppointments";
import Notifications from "../pages/donor/Notifications";

import CenterAppointments from "../pages/manager/CenterAppointments";
import Dashboard from "../pages/manager/Dashboard";
import Forecasts from "../pages/manager/Forecasts";
import Requests from "../pages/manager/Requests";
import Settings from "../pages/manager/Settings";
import Stocks from "../pages/manager/Stocks";

import Placeholder from "../pages/Placeholder";
import About from "../pages/public/About";
import Campaigns from "../pages/public/Campaigns";
import Home from "../pages/public/Home";
import Login from "../pages/public/Login";
import Needs from "../pages/public/Needs";
import Register from "../pages/public/Register";

import ProtectedRoute, { GuestRoute } from "./ProtectedRoute";
import MyDonations from "../pages/donor/MyDonations";

/**
 * Toutes les URL de l'application.
 * Les pages « Placeholder » seront remplacées progressivement par les vraies pages.
 */
export default function AppRouter() {
  return (
    <Routes>
      {/* Pages publiques : barre de navigation + pied de page */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/a-propos" element={<About />} />
        <Route path="/campagnes" element={<Campaigns />} />
        <Route path="/besoins" element={<Needs />} />

        {/* Visiteurs seulement */}
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>
      </Route>

      {/* Donneur : barre du donneur + pied de page (D2, D11, D13) */}
      <Route element={<ProtectedRoute roles={[ROLES.donor]} />}>
        <Route element={<DonorLayout />}>
          <Route path="/donneur" element={<DonorHome />} />
          <Route path="/donneur/profil" element={<DonorProfile />} />
          <Route path="/donneur/rendez-vous" element={<MyAppointments />} />
          <Route path="/donneur/reserver" element={<BookAppointment />} />
          <Route path="/donneur/notifications" element={<Notifications />} />
          <Route path="/donneur/dons" element={<MyDonations />} />
        </Route>
      </Route>

      {/* Responsable de centre : Sidebar + Topbar + barre d'onglets mobile */}
      <Route element={<ProtectedRoute roles={[ROLES.manager]} />}>
        <Route element={<ManagerLayout />}>
          <Route path="/responsable" element={<Dashboard />} />
          <Route path="/responsable/stocks" element={<Stocks />} />
          <Route path="/responsable/demandes" element={<Requests />} />
          <Route
            path="/responsable/rendez-vous"
            element={<CenterAppointments />}
          />
          <Route path="/responsable/previsions" element={<Forecasts />} />
          <Route path="/responsable/parametres" element={<Settings />} />
        </Route>
      </Route>

      {/* Personnel médical : même cadre que le responsable */}
      <Route element={<ProtectedRoute roles={[ROLES.staff]} />}>
        <Route element={<ManagerLayout items={STAFF_NAV} sectionTitle={null} />}>
          <Route path="/personnel" element={<CenterAppointments />} />
        </Route>
      </Route>

      {/* Admin : cadre dédié */}
      <Route element={<ProtectedRoute roles={[ROLES.admin]} />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<Users />} />
        </Route>
      </Route>

      {/* Vitrine des composants : seulement pendant le développement */}
      {import.meta.env.DEV && <Route path="/dev/ui" element={<DevUi />} />}

      <Route path="*" element={<Placeholder title="Page introuvable" />} />
    </Routes>
  );
}