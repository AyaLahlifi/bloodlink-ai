// Les 4 rôles de l'API (App\Enums\Role côté Laravel) et la page d'accueil de chacun.

export const ROLES = {
  donor: "donneur",
  manager: "responsable",
  staff: "personnel_medical",
  admin: "admin",
};

export const ROLE_LABELS = {
  donneur: "Donneur",
  responsable: "Responsable de centre",
  personnel_medical: "Personnel médical",
  admin: "Administrateur",
};

const ROLE_HOME = {
  donneur: "/donneur",
  responsable: "/responsable",
  personnel_medical: "/personnel",
  admin: "/admin",
};

/** Page où envoyer l'utilisateur après connexion. */
export const homeFor = (user) => ROLE_HOME[user?.role] ?? "/";
