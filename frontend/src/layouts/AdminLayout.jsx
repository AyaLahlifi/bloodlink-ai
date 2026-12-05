
import { ADMIN_NAV } from "../lib/navigation";
import ManagerLayout from "./ManagerLayout";

/**
 * Cadre de l'espace administrateur (décision D2, pas de maquette).
 * Réutilise le cadre du responsable avec les liens de l'admin (ADMIN_NAV)
 * et sans titre de section dans la Sidebar (D12).
 * Un seul lien : pas de barre d'onglets mobile (D10, géré par ManagerLayout).
 */
export default function AdminLayout() {
  return <ManagerLayout items={ADMIN_NAV} sectionTitle={null} />;
}
