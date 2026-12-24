
import {
  Bell,
  Building2,
  CalendarDays,
  ClipboardList,
  Droplet,
  Droplets,
  House,
  LayoutGrid,
  Megaphone,
  Settings,
  Sparkles,
  Users,
  Clock,
} from "lucide-react";

// Liens de navigation de chaque espace.
// Une seule liste par espace : Sidebar desktop et MobileTabBar mobile.

export const MANAGER_NAV = [
  {
    to: "/responsable",
    label: "Tableau de bord",
    short: "Accueil",
    icon: LayoutGrid,
    end: true,
    mobile: true,
  },
  {
    to: "/responsable/stocks",
    label: "Stocks",
    short: "Stocks",
    icon: Droplets,
    mobile: true,
  },
  {
    to: "/responsable/demandes",
    label: "Demandes",
    short: "Demandes",
    icon: ClipboardList,
    mobile: true,
  },
  {
    to: "/responsable/rendez-vous",
    label: "Rendez-vous",
    short: "RDV",
    icon: CalendarDays,
    mobile: true,
  },
  {
    to: "/responsable/creneaux",
    label: "Créneaux",
    short: "Créneaux",
    icon: Clock,
    mobile: true,
  },
  {
    to: "/responsable/campagnes",
    label: "Campagnes",
    short: "Campagnes",
    icon: Megaphone,
    mobile: false,
  },
  {
    to: "/responsable/previsions",
    label: "Prévisions IA",
    short: "Prévisions",
    icon: Sparkles,
    mobile: false,
  },
  {
    to: "/responsable/parametres",
    label: "Paramètres",
    short: "Paramètres",
    icon: Settings,
    mobile: false,
  },
];


/** Personnel médical. */
export const STAFF_NAV = [
  {
    to: "/personnel",
    label: "Accueil",
    short: "Accueil",
    icon: House,
    end: true,
    mobile: true,
  },
  {
    to: "/personnel/rendez-vous",
    label: "Rendez-vous",
    short: "RDV",
    icon: CalendarDays,
    mobile: true,
  },
];


/** Administrateur. */
export const ADMIN_NAV = [
  {
    to: "/admin",
    label: "Comptes",
    short: "Comptes",
    icon: Users,
    end: true,
    mobile: true,
  },
  {
    to: "/admin/centres",
    label: "Centres",
    short: "Centres",
    icon: Building2,
    mobile: true,
  },
];

/** Donneur. */
export const DONOR_NAV = [
  {
    to: "/donneur",
    label: "Mon espace",
    short: "Accueil",
    icon: House,
    end: true,
    mobile: true,
  },
  {
    to: "/donneur/rendez-vous",
    label: "Mes rendez-vous",
    short: "RDV",
    icon: CalendarDays,
    mobile: true,
  },
  {
    to: "/donneur/dons",
    label: "Mes dons",
    short: "Dons",
    icon: Droplet,
    mobile: true,
  },
  {
    to: "/donneur/notifications",
    label: "Notifications",
    short: "Alertes",
    icon: Bell,
    mobile: true,
  },
];

/** Nom de chaque espace. */
export const SPACE_LABELS = {
  responsable: "Espace gestionnaire",
  personnel_medical: "Espace personnel médical",
  admin: "Administration",
  donneur: "Espace donneur",
};
