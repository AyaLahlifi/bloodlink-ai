
// Liens de navigation de chaque espace, lus par la Sidebar (desktop) et la MobileTabBar (mobile).
// Une seule liste par espace : un lien se modifie ici, à un seul endroit.

import {
  Bell,
  CalendarDays,
  ClipboardList,
  Droplet,
  Droplets,
  House,
  LayoutGrid,
  Settings,
  Sparkles,
  Users,
  UserRound,
} from "lucide-react";

// Chaque lien :
//   to     : l'URL
//   label  : texte de la Sidebar
//   short  : texte court de la MobileTabBar
//   icon   : icône lucide-react
//   end    : true = actif seulement sur cette URL exacte
//   mobile : true = affiché aussi dans la MobileTabBar

/** Responsable de centre (maquettes 3 à 6, décision D1). */
export const MANAGER_NAV = [
  { to: "/responsable", label: "Tableau de bord", short: "Accueil", icon: LayoutGrid, end: true, mobile: true },
  { to: "/responsable/stocks", label: "Stocks", short: "Stocks", icon: Droplets, mobile: true },
  { to: "/responsable/demandes", label: "Demandes", short: "Demandes", icon: ClipboardList, mobile: true },
  { to: "/responsable/rendez-vous", label: "Rendez-vous", short: "RDV", icon: CalendarDays, mobile: true },
  { to: "/responsable/previsions", label: "Prévisions IA", short: "Prévisions", icon: Sparkles, mobile: true },
  { to: "/responsable/parametres", label: "Paramètres", short: "Paramètres", icon: Settings, mobile: false },
];

/** Personnel médical (décision D3 : il enregistre les dons lors des rendez-vous). */
export const STAFF_NAV = [
  { to: "/personnel", label: "Rendez-vous", short: "RDV", icon: CalendarDays, end: true, mobile: true },
];

/** Administrateur (décision D2). */
export const ADMIN_NAV = [
  { to: "/admin", label: "Comptes", short: "Comptes", icon: Users, end: true, mobile: true },
];

/** Donneur (US5 : notifications, US6 : rendez-vous, US10 : dons). */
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
    to: "/donneur/profil",
    label: "Mon profil",
    short: "Profil",
    icon: UserRound,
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

/** Nom de chaque espace, affiché dans la carte de la Sidebar et dans le fil d'Ariane de la Topbar. */
export const SPACE_LABELS = {
  responsable: "Espace gestionnaire",
  personnel_medical: "Espace personnel médical",
  admin: "Administration",
  donneur: "Espace donneur",
};
