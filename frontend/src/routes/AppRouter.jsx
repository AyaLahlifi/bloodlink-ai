
import { Route, Routes } from "react-router-dom";

import AdminLayout from "../layouts/AdminLayout";
import DonorLayout from "../layouts/DonorLayout";
import ManagerLayout from "../layouts/ManagerLayout";
import PublicLayout from "../layouts/PublicLayout";

import { STAFF_NAV } from "../lib/navigation";
import { ROLES } from "../lib/roles";

import Centers from "../pages/admin/Centers";
import Users from "../pages/admin/Users";
import AdminProfile from "../pages/admin/AdminProfile";
import DevUi from "../pages/dev/DevUi";

import BookAppointment from "../pages/donor/BookAppointment";
import DonorHome from "../pages/donor/DonorHome";
import DonorProfile from "../pages/donor/DonorProfile";
import MyAppointments from "../pages/donor/MyAppointments";
import Notifications from "../pages/donor/Notifications";
import MyDonations from "../pages/donor/MyDonations";

import CenterAppointments from "../pages/manager/CenterAppointments";
import MedicalDashboard from "../pages/manager/MedicalDashboard";
import CampaignsManager from "../pages/manager/Campaigns";
import Dashboard from "../pages/manager/Dashboard";
import Forecasts from "../pages/manager/Forecasts";
import Requests from "../pages/manager/Requests";
import Settings from "../pages/manager/Settings";
import Stocks from "../pages/manager/Stocks";
import Slots from "../pages/manager/Slots";

import Placeholder from "../pages/Placeholder";
import About from "../pages/public/About";
import Campaigns from "../pages/public/Campaigns";
import ForgotPassword from "../pages/public/ForgotPassword";
import Home from "../pages/public/Home";
import Login from "../pages/public/Login";
import Needs from "../pages/public/Needs";
import Register from "../pages/public/Register";
import ResetPassword from "../pages/public/ResetPassword";

import ProtectedRoute, { GuestRoute } from "./ProtectedRoute";

/**
 * Toutes les URL de l'application.
 * Les pages « Placeholder » seront remplacées progressivement par les vraies pages.
 */
export default function AppRouter() {
  return (
    <Routes>
      {/* Pages publiques */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/a-propos" element={<About />} />
        <Route path="/campagnes" element={<Campaigns />} />
        <Route path="/besoins" element={<Needs />} />

        {/* Réinitialisation du mot de passe */}
        <Route
          path="/mot-de-passe-oublie"
          element={<ForgotPassword />}
        />
        <Route
          path="/reinitialiser-mot-de-passe"
          element={<ResetPassword />}
        />

        {/* Visiteurs seulement */}
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>
      </Route>

      {/* Donneur */}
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

      {/* Responsable de centre */}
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
          <Route path="/responsable/creneaux" element={<Slots />} />
          <Route
            path="/responsable/campagnes"
            element={<CampaignsManager />}
          />
          <Route path="/responsable/parametres" element={<Settings />} />
        </Route>
      </Route>

      {/* Personnel médical */}
      <Route element={<ProtectedRoute roles={[ROLES.staff]} />}>
        <Route element={<ManagerLayout items={STAFF_NAV} sectionTitle={null} />}>
          <Route path="/personnel" element={<MedicalDashboard />} />
          <Route
            path="/personnel/rendez-vous"
            element={<CenterAppointments />}
          />
        </Route>
      </Route>

      {/* Admin */}
      <Route element={<ProtectedRoute roles={[ROLES.admin]} />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<Users />} />
          <Route path="/admin/centres" element={<Centers />} />
          <Route path="/admin/profil" element={<AdminProfile />} />
        </Route>
      </Route>

      {/* Développement */}
      {import.meta.env.DEV && <Route path="/dev/ui" element={<DevUi />} />}

      <Route path="*" element={<Placeholder title="Page introuvable" />} />
    </Routes>
  );
}
