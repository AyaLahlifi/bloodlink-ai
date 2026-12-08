import BloodGroupPill from "../ui/BloodGroupPill";
import Button from "../ui/Button";
import Modal from "../ui/Modal";
import RoleBadge from "./RoleBadge";
import UserAvatar from "./UserAvatar";

// « 15/11/2026 » : date complète (format.js n'a que « JJ/MM »)
const FULL_DATE = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const SEX_LABELS = { F: "Femme", M: "Homme" };

/** created_at (ISO, UTC) → date locale complète ; « — » si absente ou invalide. */
function formatFullDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : FULL_DATE.format(date);
}

/** birth_date (« 1995-03-14 », sans heure) → « 14/03/1995 », sans conversion de fuseau. */
function formatBirthDate(value) {
  if (!value) return "—";
  const [year, month, day] = String(value).split("-");
  return year && month && day ? `${day}/${month}/${year}` : String(value);
}

/** Valeur affichée telle que Laravel l'envoie ; booléen → Oui / Non ; vide → « — ». */
function displayValue(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Oui" : "Non";
  return String(value);
}

/** Une ligne « libellé : valeur » de la fiche. */
function Field({ label, children }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
      <dt className="text-ink-500 sm:w-40 sm:shrink-0">{label}</dt>
      <dd className="break-words text-ink-900">{children}</dd>
    </div>
  );
}

/** Un bloc titré de la fiche. */
function Section({ title, children }) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-semibold tracking-wide text-ink-500 uppercase">{title}</h3>
      <dl className="space-y-2 text-sm">{children}</dl>
    </section>
  );
}

/**
 * Fenêtre « Aperçu du compte » (page Admin, étape 6). Lecture seule, aucun appel à l'API.
 * Affiche uniquement les champs de UserResource ; « — » quand un champ est vide.
 * - user : le compte à afficher, ou null quand la fenêtre est fermée
 * - currentUserId : id de l'admin connecté (badge « Vous »)
 * - onClose : toute fermeture (Fermer, Échap, ✕, fond gris)
 */
export default function UserDetailsModal({ user, currentUserId, onClose }) {
  const profile = user?.donor_profile;

  return (
    <Modal
      open={user !== null}
      onClose={onClose}
      title="Aperçu du compte"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Fermer
        </Button>
      }
    >
      {user && (
        <div className="space-y-6">
          {/* Identité */}
          <div className="flex items-center gap-4">
            <UserAvatar name={user.name} size="lg" />
            <div className="min-w-0 space-y-1.5">
              <p className="flex flex-wrap items-center gap-2 text-lg font-bold text-ink-900">
                <span className="break-words">{user.name}</span>
                {user.id === currentUserId && (
                  <span className="rounded-full bg-page px-2 py-0.5 text-xs font-medium text-ink-500">
                    Vous
                  </span>
                )}
              </p>
              <RoleBadge role={user.role} />
            </div>
          </div>

          <Section title="Coordonnées">
            <Field label="E-mail">{displayValue(user.email)}</Field>
            <Field label="Téléphone">{displayValue(user.phone)}</Field>
            <Field label="Ville">{displayValue(user.city)}</Field>
          </Section>

          {/* Seulement pour un responsable ou un personnel médical (center renvoyé par Laravel) */}
          {user.center && (
            <Section title="Centre">
              <Field label="Nom">{displayValue(user.center.name)}</Field>
              <Field label="Ville du centre">{displayValue(user.center.city)}</Field>
            </Section>
          )}

          {/* Seulement pour un donneur (donor_profile renvoyé par Laravel) */}
          {profile && (
            <Section title="Profil donneur">
              <Field label="Groupe sanguin">
                {profile.blood_group ? <BloodGroupPill group={profile.blood_group} /> : "—"}
              </Field>
              <Field label="Sexe">{SEX_LABELS[profile.sex] ?? displayValue(profile.sex)}</Field>
              <Field label="Date de naissance">{formatBirthDate(profile.birth_date)}</Field>
              <Field label="Disponibilité">{displayValue(profile.availability)}</Field>
              <Field label="Alertes">
                {typeof profile.alerts_enabled === "boolean"
                  ? profile.alerts_enabled
                    ? "Activées"
                    : "Désactivées"
                  : displayValue(profile.alerts_enabled)}
              </Field>
            </Section>
          )}

          <Section title="Compte">
            <Field label="Inscrit le">{formatFullDate(user.created_at)}</Field>
          </Section>
        </div>
      )}
    </Modal>
  );
}