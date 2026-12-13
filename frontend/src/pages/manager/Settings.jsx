
import { useRef, useState } from "react";
import {
  Building2,
  ChevronRight,
  Droplets,
  Info,
  MapPin,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { changePassword, updateMe } from "../../api/auth";
import { errorMessage, validationErrors } from "../../api/client";
import UserAvatar from "../../components/admin/UserAvatar";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import PasswordInput from "../../components/ui/PasswordInput";
import PasswordStrength from "../../components/ui/PasswordStrength";
import Select from "../../components/ui/Select";
import { useAuth } from "../../context/auth";
import { SPACE_LABELS } from "../../lib/navigation";
import { ROLE_LABELS } from "../../lib/roles";
import { passwordStrength } from "../../lib/passwordStrength";
import {
  compactPhone,
  isValidMoroccanPhone,
  nameError,
} from "../../lib/accountValidation";
import { useCities, cityOptions } from "../../hooks/useCities";

const CARD_STYLE =
  "relative overflow-hidden transition-shadow duration-200 hover:shadow-md motion-reduce:transition-none";

const EMPTY_PASSWORD_FORM = {
  current_password: "",
  password: "",
  password_confirmation: "",
};

function formFrom(user) {
  return {
    name: user?.name ?? "",
    phone: user?.phone ?? "",
    city: user?.city ?? "",
  };
}

function getChanges(form, initial) {
  const changes = {};

  const name = form.name.trim();
  const initialName = initial.name.trim();

  if (name !== initialName) {
    changes.name = name;
  }

  const phone = compactPhone(form.phone);
  const initialPhone = compactPhone(initial.phone);

  if (phone !== initialPhone) {
    changes.phone = phone;
  }

  const city = form.city.trim();
  const initialCity = initial.city.trim();

  if (city !== initialCity) {
    changes.city = city;
  }

  return changes;
}

function AccentBar() {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-x-0 top-0 h-1 bg-blood-600"
    />
  );
}

function CardHeading({ id, icon: Icon, title, subtitle }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blood-50 text-blood-600"
      >
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <h2 id={id} className="text-lg font-semibold text-ink-900">
          {title}
        </h2>
        <p className="text-sm text-ink-500">{subtitle}</p>
      </div>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-page motion-reduce:transition-none">
      <Icon
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-blood-600"
      />
      <div className="min-w-0">
        <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
          {label}
        </dt>
        <dd className="mt-0.5 break-words text-sm font-medium text-ink-900">
          {value || "—"}
        </dd>
      </div>
    </div>
  );
}

export default function Settings() {
  const { user, setUser } = useAuth();
  const center = user?.center ?? null;

  const { status: citiesStatus, cities, retry } = useCities();

  const [form, setForm] = useState(() => formFrom(user));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(false);

  const [passwordForm, setPasswordForm] = useState(EMPTY_PASSWORD_FORM);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [changingPassword, setChangingPassword] = useState(false);

  const saved = formFrom(user);
  const changes = getChanges(form, saved);
  const changed = Object.keys(changes).length > 0;

  const availableCities = cityOptions(cities, form.city);
  const roleLabel = ROLE_LABELS[user?.role] ?? user?.role;

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  const handleReset = () => {
    setForm(formFrom(user));
    setErrors({});
  };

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

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();

    const nextErrors = {};

    if (!passwordForm.current_password) {
      nextErrors.current_password = "Le mot de passe actuel est obligatoire.";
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
      setPasswordForm(EMPTY_PASSWORD_FORM);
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
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saveLock.current || !changed) return;

    const nextErrors = {};

    if ("name" in changes) {
      const error = nameError(form.name);
      if (error) nextErrors.name = error;
    }

    if ("phone" in changes) {
      if (!form.phone.trim()) {
        nextErrors.phone = "Le téléphone est obligatoire.";
      } else if (!isValidMoroccanPhone(form.phone)) {
        nextErrors.phone =
          "Numéro marocain invalide (05, 06 ou 07).";
      }
    }

    if ("city" in changes) {
      if (!form.city.trim()) {
        nextErrors.city = "La ville est obligatoire.";
      } else if (form.city.trim().length > 100) {
        nextErrors.city = "100 caractères maximum.";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error("Vérifiez les champs indiqués.");
      return;
    }

    saveLock.current = true;
    setSaving(true);
    setErrors({});

    try {
      const updated = await updateMe(changes);

      const mergedUser = {
        ...user,
        ...updated,
        center: updated?.center ?? user?.center ?? null,
      };

      setUser((previous) => ({
        ...previous,
        ...updated,
        center: updated?.center ?? previous?.center ?? center,
      }));

      setForm(formFrom(mergedUser));
      toast.success("Profil mis à jour.");
    } catch (error) {
      if (error.response?.status === 422) {
        setErrors(validationErrors(error));
        toast.error("Vérifiez les champs indiqués.");
      } else {
        toast.error(errorMessage(error));
      }
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <nav aria-label="Fil d'Ariane" className="lg:hidden">
          <ol className="flex items-center gap-1.5 text-xs text-ink-500">
            <li>{SPACE_LABELS[user?.role] ?? "Espace responsable"}</li>
            <li aria-hidden="true">
              <ChevronRight size={12} />
            </li>
            <li aria-current="page" className="font-medium text-ink-900">
              Paramètres
            </li>
          </ol>
        </nav>

        <h1 className="text-3xl font-bold text-ink-900 lg:text-4xl">
          Paramètres
        </h1>
        <p className="text-ink-500">
          Gérez les informations de votre compte et de votre centre.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Card
          as="section"
          aria-labelledby="settings-profile-title"
          className={`${CARD_STYLE} space-y-6 lg:col-span-2`}
        >
          <AccentBar />

          <div className="flex flex-col gap-4 rounded-xl bg-blood-50/60 p-4 sm:flex-row sm:items-center">
            <UserAvatar
              name={user?.name ?? ""}
              size="lg"
              className="ring-4 ring-white"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-bold text-ink-900">
                {user?.name || "—"}
              </p>
              <p className="truncate text-sm text-ink-500">
                {user?.email || "—"}
              </p>
            </div>
            {roleLabel && (
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-blood-600 ring-1 ring-line">
                <ShieldCheck aria-hidden="true" className="size-3.5" />
                {roleLabel}
              </span>
            )}
          </div>

          <CardHeading
            id="settings-profile-title"
            icon={UserRound}
            title="Mon profil"
            subtitle="Nom, téléphone et ville modifiables."
          />

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Input
              label="Nom"
              name="name"
              value={form.name}
              onChange={handleChange}
              error={errors.name}
              autoComplete="name"
              disabled={saving}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Téléphone"
                name="phone"
                type="tel"
                placeholder="06 12 34 56 78"
                value={form.phone}
                onChange={handleChange}
                error={errors.phone}
                autoComplete="tel"
                disabled={saving}
              />

              <div>
                <Select
                  label="Ville"
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  error={errors.city}
                  placeholder={
                    citiesStatus === "loading"
                      ? "Chargement des villes..."
                      : "Choisir une ville"
                  }
                  options={availableCities}
                  disabled={saving || citiesStatus !== "success"}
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
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-ink-500">
                {changed
                  ? "Modifications non enregistrées."
                  : "Aucune modification en cours."}
              </p>

              <div className="flex flex-wrap justify-end gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleReset}
                  disabled={saving || !changed}
                >
                  Annuler les modifications
                </Button>

                <Button type="submit" disabled={saving || !changed}>
                  {saving ? "Enregistrement..." : "Enregistrer"}
                </Button>
              </div>
            </div>
          </form>
        </Card>

        <Card
          as="section"
          aria-labelledby="settings-center-title"
          className={`${CARD_STYLE} space-y-5`}
        >
          <AccentBar />

          <CardHeading
            id="settings-center-title"
            icon={Building2}
            title="Mon centre"
            subtitle="Informations en lecture seule."
          />

          {center ? (
            <dl className="space-y-1 rounded-xl border border-line p-1">
              <InfoRow
                icon={Building2}
                label="Nom du centre"
                value={center.name}
              />
              <InfoRow
                icon={MapPin}
                label="Ville"
                value={center.city}
              />
            </dl>
          ) : (
            <p className="flex items-start gap-2 rounded-xl border border-dashed border-line px-3 py-3 text-sm text-ink-500">
              <MapPin
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              Votre compte n'est rattaché à aucun centre.
            </p>
          )}

          <p className="flex items-start gap-2 text-xs text-ink-500">
            <Info
              aria-hidden="true"
              className="mt-0.5 size-3.5 shrink-0"
            />
            Pour modifier le centre de rattachement, contactez un administrateur.
          </p>

          <Link
            to="/responsable/stocks"
            className="group flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-blood-600 transition-colors hover:border-blood-600 hover:bg-blood-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600 motion-reduce:transition-none"
          >
            <span className="flex items-center gap-2">
              <Droplets
                aria-hidden="true"
                className="size-4 shrink-0"
              />
              Gérer les stocks et les seuils d'alerte
            </span>

            <ChevronRight
              aria-hidden="true"
              className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
            />
          </Link>
        </Card>
      </div>

      {/* Sécurité du compte */}
      <Card
        as="section"
        aria-labelledby="settings-security-title"
        className={`${CARD_STYLE} space-y-6`}
      >
        <AccentBar />

        <CardHeading
          id="settings-security-title"
          icon={ShieldCheck}
          title="Sécurité du compte"
          subtitle="Modifiez votre mot de passe pour protéger votre compte."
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

            <PasswordStrength
              password={passwordForm.password}
              className="mt-2"
            />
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
    </div>
  );
}
