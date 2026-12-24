
import { useState } from "react";
import {
  BadgeCheck,
  Bell,
  CalendarClock,
  CircleCheck,
  Droplet,
  Loader2,
  Mail,
  MapPin,
  Save,
  UserRound,
  UserX,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { changePassword, updateMe } from "../../api/auth";
import { errorMessage, validationErrors } from "../../api/client";
import {
  compactPhone,
  isValidMoroccanPhone,
  nameError,
} from "../../lib/accountValidation";
import { useCities, cityOptions } from "../../hooks/useCities";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Input from "../../components/ui/Input";
import PasswordInput from "../../components/ui/PasswordInput";
import PasswordStrength from "../../components/ui/PasswordStrength";
import Select from "../../components/ui/Select";
import { useAuth } from "../../context/auth";
import { passwordStrength } from "../../lib/passwordStrength";
import { ROLE_LABELS } from "../../lib/roles";

const SEX_OPTIONS = [
  { value: "F", label: "Femme" },
  { value: "M", label: "Homme" },
];

const COMPLETION_FIELDS = [
  { label: "nom", get: (user) => user.name },
  { label: "téléphone", get: (user) => user.phone },
  { label: "ville", get: (user) => user.city },
  { label: "groupe sanguin", get: (user) => user.donor_profile?.blood_group },
  { label: "sexe", get: (user) => user.donor_profile?.sex },
  { label: "date de naissance", get: (user) => user.donor_profile?.birth_date },
  { label: "disponibilités", get: (user) => user.donor_profile?.availability },
];

function todayIso() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 10);
}

function initialsOf(name = "") {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return `${words[0][0]}${last}`.toUpperCase();
}

function formFromUser(user) {
  const profile = user?.donor_profile;

  return {
    name: user?.name ?? "",
    phone: user?.phone ?? "",
    city: user?.city ?? "",
    sex: profile?.sex ?? "",
    birth_date: profile?.birth_date ?? "",
    availability: profile?.availability ?? "",
    alerts_enabled: Boolean(profile?.alerts_enabled),
  };
}

function validate(form, changes) {
  const errors = {};

  if ("name" in changes) {
    const error = nameError(form.name);
    if (error) errors.name = error;
  }

  if ("phone" in changes) {
    if (!form.phone.trim()) {
      errors.phone = "Le téléphone est obligatoire.";
    } else if (!isValidMoroccanPhone(form.phone)) {
      errors.phone = "Numéro marocain invalide (05, 06 ou 07).";
    }
  }

  if ("city" in changes) {
    if (!form.city.trim()) {
      errors.city = "La ville est obligatoire.";
    } else if (form.city.trim().length > 100) {
      errors.city = "100 caractères maximum.";
    }
  }

  if ("sex" in changes && !form.sex) {
    errors.sex = "Indiquez votre sexe.";
  }

  if ("birth_date" in changes) {
    if (!form.birth_date) {
      errors.birth_date = "La date de naissance est obligatoire.";
    } else if (form.birth_date >= todayIso()) {
      errors.birth_date = "La date doit être dans le passé.";
    }
  }

  if (
    "availability" in changes &&
    form.availability.trim().length > 255
  ) {
    errors.availability = "255 caractères maximum.";
  }

  return errors;
}

function changedFields(form, initial) {
  const changes = {};

  for (const field of ["name", "city"]) {
    const value = form[field].trim();
    const previous = initial[field].trim();

    if (value !== previous) changes[field] = value;
  }

  const phone = compactPhone(form.phone);
  const initialPhone = compactPhone(initial.phone);

  if (phone !== initialPhone) {
    changes.phone = phone;
  }

  for (const field of ["sex", "birth_date"]) {
    if (form[field] !== initial[field]) {
      changes[field] = form[field];
    }
  }

  const availability = form.availability.trim();

  if (availability !== initial.availability) {
    changes.availability = availability === "" ? null : availability;
  }

  if (form.alerts_enabled !== initial.alerts_enabled) {
    changes.alerts_enabled = form.alerts_enabled;
  }

  return changes;
}

function SectionTitle({ id, icon: Icon, title, description }) {
  return (
    <div className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blood-50 text-blood-600"
      >
        <Icon className="size-4.5" />
      </span>
      <div>
        <h2 id={id} className="text-lg font-semibold text-ink-900">
          {title}
        </h2>
        {description && (
          <p className="mt-0.5 text-sm text-ink-500">{description}</p>
        )}
      </div>
    </div>
  );
}

export default function DonorProfile() {
  const { user, setUser } = useAuth();
  const reduceMotion = useReducedMotion();
  const { status: citiesStatus, cities, retry } = useCities();

  const initial = formFromUser(user);

  const [form, setForm] = useState(initial);
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [savedAt, setSavedAt] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    current_password: "",
    password: "",
    password_confirmation: "",
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [changingPassword, setChangingPassword] = useState(false);

  const changes = changedFields(form, initial);
  const clientErrors = validate(form, changes);
  const hasChanges = Object.keys(changes).length > 0;

  const canSubmit =
    hasChanges &&
    Object.keys(changes).every((field) => !clientErrors[field]) &&
    !submitting;

  const availableCities = cityOptions(cities, form.city);

  const reveal = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.3,
            delay,
            ease: [0.22, 1, 0.36, 1],
          },
        };

  if (!user?.donor_profile) {
    return (
      <main className="space-y-8">
        <h1 className="text-3xl font-bold text-ink-900 lg:text-4xl">
          Mon profil
        </h1>
        <EmptyState
          icon={UserX}
          title="Profil donneur introuvable"
          description="Votre compte n'a pas de profil donneur. Contactez votre centre."
        />
      </main>
    );
  }

  const update = (field) => (event) => {
    const value =
      field === "alerts_enabled"
        ? event.target.checked
        : event.target.value;

    setForm((previous) => ({ ...previous, [field]: value }));

    if (serverErrors[field]) {
      setServerErrors((previous) => ({
        ...previous,
        [field]: undefined,
      }));
    }
  };

  const errorFor = (field) =>
    serverErrors[field] ??
    (touched[field] ? clientErrors[field] : undefined);

  const fieldProps = (field) => ({
    value: form[field],
    onChange: update(field),
    onBlur: () =>
      setTouched((previous) => ({ ...previous, [field]: true })),
    error: errorFor(field),
    disabled: submitting,
  });

  const handleCancel = () => {
    setForm(initial);
    setTouched({});
    setServerErrors({});
  };

  async function handleSubmit(event) {
    event.preventDefault();

    setTouched(
      Object.fromEntries(
        Object.keys(changes).map((field) => [field, true]),
      ),
    );

    if (!canSubmit) return;

    setSubmitting(true);
    setServerErrors({});

    try {
      const updated = await updateMe(changes);

      setUser(updated);
      setForm(formFromUser(updated));
      setTouched({});
      setSavedAt(true);

      toast.success("Profil mis à jour");
    } catch (error) {
      const fieldErrors = validationErrors(error);
      setServerErrors(fieldErrors);

      if (Object.keys(fieldErrors).length === 0) {
        toast.error(errorMessage(error));
      } else {
        toast.error("Certaines informations sont invalides.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const updatePasswordField = (field) => (event) => {
    const value = event.target.value;

    setPasswordForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setPasswordErrors((previous) => ({
      ...previous,
      [field]: undefined,
    }));
  };

  async function handlePasswordSubmit(event) {
    event.preventDefault();

    const nextErrors = {};

    if (!passwordForm.current_password) {
      nextErrors.current_password =
        "Le mot de passe actuel est obligatoire.";
    }

    if (!passwordForm.password) {
      nextErrors.password = "Le nouveau mot de passe est obligatoire.";
    } else if (!passwordStrength(passwordForm.password).valid) {
      nextErrors.password =
        "Le mot de passe ne respecte pas tous les critères.";
    }

    if (!passwordForm.password_confirmation) {
      nextErrors.password_confirmation =
        "Confirmez le nouveau mot de passe.";
    } else if (
      passwordForm.password_confirmation !== passwordForm.password
    ) {
      nextErrors.password_confirmation =
        "Les mots de passe ne correspondent pas.";
    }

    if (
      passwordForm.current_password &&
      passwordForm.password &&
      passwordForm.current_password === passwordForm.password
    ) {
      nextErrors.password =
        "Le nouveau mot de passe doit être différent de l'ancien.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setPasswordErrors(nextErrors);
      return;
    }

    setChangingPassword(true);
    setPasswordErrors({});

    try {
      const response = await changePassword(passwordForm);

      toast.success(response.message);

      setPasswordForm({
        current_password: "",
        password: "",
        password_confirmation: "",
      });

      setPasswordErrors({});
    } catch (error) {
      const fieldErrors = validationErrors(error);
      setPasswordErrors(fieldErrors);

      if (Object.keys(fieldErrors).length === 0) {
        toast.error(errorMessage(error));
      }
    } finally {
      setChangingPassword(false);
    }
  }

  const missing = COMPLETION_FIELDS.filter(
    (field) => !field.get(user),
  ).map((field) => field.label);

  const completion = Math.round(
    ((COMPLETION_FIELDS.length - missing.length) /
      COMPLETION_FIELDS.length) *
      100,
  );

  const availabilityError = errorFor("availability");
  const bloodGroup = user.donor_profile.blood_group;
  const bloodGroupLabel = bloodGroup
    ? bloodGroup.replace("-", "−")
    : "—";

  return (
    <main className="space-y-6">
      <motion.section
        {...reveal(0)}
        aria-labelledby="profile-title"
        className="rounded-card bg-linear-to-br from-blood-600 to-blood-800 p-5 text-white shadow-sm sm:p-6"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span
              aria-hidden="true"
              className="flex size-16 shrink-0 items-center justify-center rounded-full bg-white/15 text-xl font-bold ring-2 ring-white/30 sm:size-20 sm:text-2xl"
            >
              {initialsOf(user.name)}
            </span>

            <div className="min-w-0">
              <p className="text-sm text-white/80">Mon profil</p>
              <h1
                id="profile-title"
                className="text-2xl font-bold break-words sm:text-3xl"
              >
                {user.name}
              </h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/85">
                {user.city && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin aria-hidden="true" className="size-4" />
                    {user.city}
                  </span>
                )}
                <span>Merci d'être donneur BloodLink.</span>
              </p>
            </div>
          </div>

          <div className="w-full sm:max-w-64">
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-medium">Profil complété</span>
              <span className="font-bold">{completion} %</span>
            </div>

            <div
              role="progressbar"
              aria-label="Complétion du profil"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={completion}
              className="mt-2 h-2 overflow-hidden rounded-full bg-white/20"
            >
              <motion.div
                className="h-full origin-left rounded-full bg-white"
                initial={reduceMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: completion / 100 }}
                transition={{
                  duration: 0.6,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            </div>

            <p className="mt-2 text-xs text-white/80">
              {missing.length === 0
                ? "Toutes vos informations sont renseignées."
                : `À compléter : ${missing.join(", ")}.`}
            </p>
          </div>
        </div>
      </motion.section>

      <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
        <motion.div
          {...reveal(0.05)}
          className="space-y-6 lg:sticky lg:top-6"
        >
          <Card
            as="section"
            aria-labelledby="blood-title"
            className="text-center"
          >
            <h2
              id="blood-title"
              className="text-sm font-medium text-ink-500"
            >
              Mon groupe sanguin
            </h2>

            <div className="mt-4 flex justify-center">
              <span className="relative flex size-28 items-center justify-center rounded-full bg-linear-to-br from-blood-600 to-blood-800 text-4xl font-bold text-white shadow-lg shadow-blood-600/25">
                {bloodGroupLabel}
                <span
                  aria-hidden="true"
                  className="absolute -right-1 -bottom-1 flex size-9 items-center justify-center rounded-full bg-white text-blood-600 shadow-sm ring-1 ring-line"
                >
                  <Droplet className="size-4.5" />
                </span>
              </span>
            </div>

            <p className="mt-4 text-xs text-ink-500">
              Lecture seule · En cas d'erreur, contactez votre centre.
            </p>
          </Card>

          <Card
            as="section"
            aria-labelledby="account-title"
            className="space-y-4"
          >
            <h2
              id="account-title"
              className="text-lg font-semibold text-ink-900"
            >
              Mon compte
            </h2>

            <dl className="space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <Mail
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-ink-500"
                />
                <div className="min-w-0">
                  <dt className="text-ink-500">E-mail</dt>
                  <dd className="break-words text-ink-900">
                    {user.email}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <BadgeCheck
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-ink-500"
                />
                <div>
                  <dt className="text-ink-500">Type de compte</dt>
                  <dd className="text-ink-900">
                    {ROLE_LABELS[user.role] ?? user.role}
                  </dd>
                </div>
              </div>
            </dl>
          </Card>
        </motion.div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-6 lg:col-span-2"
        >
          <motion.div {...reveal(0.1)}>
            <Card
              as="section"
              aria-labelledby="personal-title"
              className="space-y-5"
            >
              <SectionTitle
                id="personal-title"
                icon={UserRound}
                title="Informations personnelles"
                description="Le sexe et la date de naissance servent au calcul de votre éligibilité."
              />

              <div className="grid gap-5 sm:grid-cols-2">
                <Input
                  label="Nom complet"
                  autoComplete="name"
                  className="sm:col-span-2"
                  {...fieldProps("name")}
                />

                <Input
                  label="Téléphone"
                  type="tel"
                  placeholder="06 12 34 56 78"
                  autoComplete="tel"
                  {...fieldProps("phone")}
                />

                <div>
                  <Select
                    label="Ville"
                    placeholder={
                      citiesStatus === "loading"
                        ? "Chargement des villes..."
                        : "Choisir une ville"
                    }
                    options={availableCities}
                    {...fieldProps("city")}
                    disabled={submitting || citiesStatus !== "success"}
                  />

                  {citiesStatus === "error" && (
                    <div className="mt-2">
                      <p className="text-sm text-blood-600">
                        Impossible de charger les villes.
                      </p>
                      <button
                        type="button"
                        onClick={retry}
                        className="mt-1 text-sm font-semibold text-blood-600 hover:underline"
                      >
                        Réessayer
                      </button>
                    </div>
                  )}
                </div>

                <Select
                  label="Sexe"
                  placeholder="Choisir"
                  options={SEX_OPTIONS}
                  {...fieldProps("sex")}
                />

                <Input
                  label="Date de naissance"
                  type="date"
                  max={todayIso()}
                  autoComplete="bday"
                  {...fieldProps("birth_date")}
                />
              </div>
            </Card>
          </motion.div>

          <motion.div {...reveal(0.15)}>
            <Card
              as="section"
              aria-labelledby="preferences-title"
              className="space-y-5"
            >
              <SectionTitle
                id="preferences-title"
                icon={CalendarClock}
                title="Préférences de don"
                description="Aidez les centres à vous contacter au bon moment."
              />

              <div>
                <label
                  htmlFor="profile-availability"
                  className="mb-1 block text-sm font-semibold text-ink-900"
                >
                  Disponibilités{" "}
                  <span className="font-normal text-ink-500">
                    (facultatif)
                  </span>
                </label>

                <input
                  id="profile-availability"
                  type="text"
                  maxLength={255}
                  placeholder="Ex. : matin en semaine"
                  value={form.availability}
                  onChange={update("availability")}
                  onBlur={() =>
                    setTouched((previous) => ({
                      ...previous,
                      availability: true,
                    }))
                  }
                  disabled={submitting}
                  aria-invalid={Boolean(availabilityError)}
                  aria-describedby={
                    availabilityError
                      ? "profile-availability-error"
                      : undefined
                  }
                  className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-ink-900 placeholder:text-ink-500 focus-visible:outline-2 focus-visible:outline-blood-600 ${
                    availabilityError
                      ? "border-blood-600"
                      : "border-line"
                  }`}
                />

                {availabilityError && (
                  <p
                    id="profile-availability-error"
                    className="mt-1 text-sm text-blood-600"
                  >
                    {availabilityError}
                  </p>
                )}
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-line bg-page px-4 py-3">
                <span className="flex items-start gap-3">
                  <Bell
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-blood-600"
                  />
                  <span className="text-sm">
                    <span className="block font-semibold text-ink-900">
                      Recevoir les alertes de besoins
                    </span>
                    <span className="block text-ink-500">
                      Vous êtes prévenu quand un centre de votre ville
                      recherche votre groupe sanguin.
                    </span>
                  </span>
                </span>

                <input
                  type="checkbox"
                  role="switch"
                  checked={form.alerts_enabled}
                  onChange={update("alerts_enabled")}
                  disabled={submitting}
                  className="peer sr-only"
                />

                <span
                  aria-hidden="true"
                  className="relative h-6 w-11 shrink-0 rounded-full bg-line transition-colors peer-checked:bg-blood-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blood-600 peer-disabled:opacity-50 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:after:translate-x-5 motion-reduce:transition-none motion-reduce:after:transition-none"
                />
              </label>

              {serverErrors.alerts_enabled && (
                <p className="text-sm text-blood-600">
                  {serverErrors.alerts_enabled}
                </p>
              )}
            </Card>
          </motion.div>

          <div className="sticky bottom-4 z-10">
            <div
              className={`flex flex-col gap-3 rounded-card border bg-white p-4 shadow-lg transition-colors motion-reduce:transition-none sm:flex-row sm:items-center sm:justify-between ${
                hasChanges ? "border-blood-600/30" : "border-line"
              }`}
            >
              <p role="status" className="flex items-center gap-2 text-sm">
                {hasChanges ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="size-2 rounded-full bg-blood-600"
                    />
                    <span className="font-medium text-ink-900">
                      Modifications non enregistrées
                    </span>
                  </>
                ) : savedAt ? (
                  <>
                    <CircleCheck
                      aria-hidden="true"
                      className="size-4 text-ok-700"
                    />
                    <span className="text-ok-700">
                      Profil enregistré
                    </span>
                  </>
                ) : (
                  <span className="text-ink-500">
                    Vos informations sont à jour.
                  </span>
                )}
              </p>

              <div className="flex gap-3 sm:shrink-0">
                <Button
                  variant="secondary"
                  onClick={handleCancel}
                  disabled={!hasChanges || submitting}
                  className="flex-1 sm:flex-none"
                >
                  Annuler
                </Button>

                <Button
                  type="submit"
                  disabled={!canSubmit}
                  className="flex-1 sm:flex-none"
                >
                  <span className="inline-flex items-center justify-center gap-2">
                    {submitting ? (
                      <Loader2
                        aria-hidden="true"
                        className="size-4 animate-spin motion-reduce:animate-none"
                      />
                    ) : (
                      <Save aria-hidden="true" className="size-4" />
                    )}
                    {submitting ? "Enregistrement..." : "Enregistrer"}
                  </span>
                </Button>
              </div>
            </div>
          </div>
        </form>
      </div>

      <Card
        as="section"
        aria-labelledby="donor-security-title"
        className="space-y-6"
      >
        <SectionTitle
          id="donor-security-title"
          icon={BadgeCheck}
          title="Sécurité du compte"
          description="Modifiez votre mot de passe pour protéger votre compte."
        />

        <form
          onSubmit={handlePasswordSubmit}
          noValidate
          className="max-w-xl space-y-4"
        >
          <PasswordInput
            label="Mot de passe actuel"
            autoComplete="current-password"
            value={passwordForm.current_password}
            onChange={updatePasswordField("current_password")}
            error={passwordErrors.current_password}
            disabled={changingPassword}
          />

          <div>
            <PasswordInput
              label="Nouveau mot de passe"
              autoComplete="new-password"
              value={passwordForm.password}
              onChange={updatePasswordField("password")}
              error={passwordErrors.password}
              disabled={changingPassword}
            />

            <PasswordStrength password={passwordForm.password} />
          </div>

          <PasswordInput
            label="Confirmer le nouveau mot de passe"
            autoComplete="new-password"
            value={passwordForm.password_confirmation}
            onChange={updatePasswordField("password_confirmation")}
            error={passwordErrors.password_confirmation}
            disabled={changingPassword}
          />

          <div className="border-t border-line pt-4">
            <Button
              type="submit"
              disabled={
                changingPassword ||
                !passwordForm.current_password ||
                !passwordForm.password ||
                !passwordForm.password_confirmation
              }
            >
              {changingPassword
                ? "Modification en cours..."
                : "Modifier le mot de passe"}
            </Button>
          </div>
        </form>
      </Card>
    </main>
  );
}
