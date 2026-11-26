import { Route, Routes } from "react-router-dom";
import { ROLES } from "../lib/roles";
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
      {/* Public */}
      <Route path="/" element={<Home />} />

      {/* Visiteurs seulement */}
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Placeholder title="Inscription" />} />
      </Route>

      {/* Donneur */}
      <Route element={<ProtectedRoute roles={[ROLES.donor]} />}>
        <Route
          path="/donneur"
          element={<Placeholder title="Espace donneur" />}
        />
      </Route>

      {/* Responsable de centre */}
      <Route element={<ProtectedRoute roles={[ROLES.manager]} />}>
        <Route
          path="/responsable"
          element={<Placeholder title="Tableau de bord du centre" />}
        />
      </Route>

      {/* Personnel médical */}
      <Route element={<ProtectedRoute roles={[ROLES.staff]} />}>
        <Route
          path="/personnel"
          element={<Placeholder title="Espace personnel médical" />}
        />
      </Route>

      {/* Admin */}
      <Route element={<ProtectedRoute roles={[ROLES.admin]} />}>
        <Route
          path="/admin"
          element={<Placeholder title="Gestion des comptes" />}
        />
      </Route>

      <Route path="*" element={<Placeholder title="Page introuvable" />} />
    </Routes>
  );
}
