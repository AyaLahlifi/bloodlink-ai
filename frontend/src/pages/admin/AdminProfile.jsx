
import { useEffect, useState } from "react";
import {
  LockKeyhole,
  Save,
  ShieldCheck,
  UserRound,
  Mail,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { changePassword, updateMe } from "../../api/auth";
import { errorMessage, validationErrors } from "../../api/client";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import PasswordInput from "../../components/ui/PasswordInput";
import PasswordStrength from "../../components/ui/PasswordStrength";
import Button from "../../components/ui/Button";
import { useAuth } from "../../context/auth";

const EMPTY_PROFILE = {
  name: "",
  phone: "",
  city: "",
};

const EMPTY_PASSWORD = {
  current_password: "",
  password: "",
  password_confirmation: "",
};

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

export default function AdminProfile() {
  const { user, setUser } = useAuth();

  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState(EMPTY_PASSWORD);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    setProfile({
      name: user?.name ?? "",
      phone: user?.phone ?? "",
      city: user?.city ?? "",
    });
  }, [user]);

  const updateProfileField = (event) => {
    const { name, value } = event.target;

    setProfile((current) => ({
      ...current,
      [name]: value,
    }));

    setProfileErrors((current) => ({
      ...current,
      [name]: undefined,
    }));
  };

  const updatePasswordField = (event) => {
    const { name, value } = event.target;

    setPasswordForm((current) => ({
      ...current,
      [name]: value,
    }));

    setPasswordErrors((current) => ({
      ...current,
      [name]: undefined,
    }));
  };

  async function handleProfileSubmit(event) {
    event.preventDefault();

    setSavingProfile(true);
    setProfileErrors({});

    try {
      const response = await updateMe(profile);
      const updatedUser = response?.data ?? response;

      setUser(updatedUser);

      toast.success("Vos informations ont été mises à jour.");
    } catch (error) {
      const fields = validationErrors(error);

      if (Object.keys(fields).length > 0) {
        setProfileErrors(fields);
      } else {
        toast.error(errorMessage(error));
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();

    setChangingPassword(true);
    setPasswordErrors({});

    try {
      const response = await changePassword(passwordForm);

      toast.success(
        response?.message ?? "Votre mot de passe a été modifié."
      );

      setPasswordForm(EMPTY_PASSWORD);
    } catch (error) {
      const fields = validationErrors(error);

      if (Object.keys(fields).length > 0) {
        setPasswordErrors(fields);
      } else {
        toast.error(errorMessage(error));
      }
    } finally {
      setChangingPassword(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-7 pb-8">

      {/* En-tête */}
      <header>
        <div className="flex items-center gap-2 text-sm font-semibold text-blood-600">
          <UserRound size={17} />
          <span>Espace administration</span>
        </div>

        <h1 className="mt-2 text-3xl font-bold text-ink-900 lg:text-4xl">
          Mon profil
        </h1>

        <p className="mt-2 text-sm text-ink-500 sm:text-base">
          Gérez vos informations personnelles et la sécurité de votre compte.
        </p>
      </header>

      {/* Carte identité */}
      <section
        className="overflow-hidden rounded-2xl p-6 text-white shadow-lg sm:p-8"
        style={{
          background:
            "linear-gradient(115deg, #991b35 0%, #d52d43 50%, #f47b91 100%)",
        }}
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex size-20 shrink-0 items-center justify-center rounded-2xl border border-white/30 bg-white/20 text-2xl font-bold shadow-sm">
            {initials(user?.name)}
          </div>

          <div className="min-w-0">
            <div className="mb-2 flex items-center gap-2">
              <span className="rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider">
                Administrateur
              </span>

              <Sparkles size={16} className="text-rose-100" />
            </div>

            <h2 className="truncate text-2xl font-bold">
              {user?.name ?? "Administrateur"}
            </h2>

            <p className="mt-2 flex items-center gap-2 text-sm text-white/90">
              <Mail size={15} />
              <span className="break-all">{user?.email}</span>
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-white/25 pt-4">
          <p className="text-sm text-white/90">
            Bienvenue dans votre espace personnel BloodLink AI.
          </p>
        </div>
      </section>

      {/* Informations personnelles */}
      <Card className="overflow-hidden !p-0">
        <div
          className="flex items-center gap-4 border-b border-rose-100 px-5 py-5 sm:px-7"
          style={{
            background:
              "linear-gradient(100deg, #fff1f2 0%, #fffafa 65%, #f0f9ff 100%)",
          }}
        >
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-100 to-red-200 text-blood-600 shadow-sm">
            <UserRound size={23} />
          </div>

          <div>
            <h2 className="font-bold text-ink-900">
              Informations personnelles
            </h2>

            <p className="mt-1 text-sm text-ink-500">
              Modifiez les informations de votre compte.
            </p>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit} className="space-y-6 p-5 sm:p-7">
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
            <Input
              label="Nom complet"
              name="name"
              value={profile.name}
              onChange={updateProfileField}
              error={profileErrors.name}
              autoComplete="name"
              required
            />

            <Input
              label="Adresse e-mail"
              type="email"
              value={user?.email ?? ""}
              disabled
              readOnly
              autoComplete="email"
            />

            <Input
              label="Téléphone"
              name="phone"
              type="tel"
              value={profile.phone}
              onChange={updateProfileField}
              error={profileErrors.phone}
              autoComplete="tel"
            />

            <Input
              label="Ville"
              name="city"
              value={profile.city}
              onChange={updateProfileField}
              error={profileErrors.city}
              autoComplete="address-level2"
            />
          </div>

          <div className="flex justify-end border-t border-line pt-5">
            <Button
              type="submit"
              icon={Save}
              loading={savingProfile}
              disabled={savingProfile}
            >
              Enregistrer les modifications
            </Button>
          </div>
        </form>
      </Card>

      {/* Sécurité du compte */}
      <Card className="overflow-hidden !p-0">
        <div
          className="flex items-center gap-4 border-b border-sky-100 px-5 py-5 sm:px-7"
          style={{
            background:
              "linear-gradient(100deg, #eff8ff 0%, #f8fcff 60%, #fff1f2 100%)",
          }}
        >
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-100 to-rose-100 text-blood-600 shadow-sm">
            <ShieldCheck size={23} />
          </div>

          <div>
            <h2 className="font-bold text-ink-900">
              Sécurité du compte
            </h2>

            <p className="mt-1 text-sm text-ink-500">
              Protégez votre compte en mettant à jour votre mot de passe.
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-5 p-5 sm:p-7">
          <PasswordInput
            label="Mot de passe actuel"
            name="current_password"
            value={passwordForm.current_password}
            onChange={updatePasswordField}
            error={passwordErrors.current_password}
            autoComplete="current-password"
            required
          />

          <div className="space-y-2">
            <PasswordInput
              label="Nouveau mot de passe"
              name="password"
              value={passwordForm.password}
              onChange={updatePasswordField}
              error={passwordErrors.password}
              autoComplete="new-password"
              required
            />

            <PasswordStrength password={passwordForm.password} />
          </div>

          <PasswordInput
            label="Confirmer le nouveau mot de passe"
            name="password_confirmation"
            value={passwordForm.password_confirmation}
            onChange={updatePasswordField}
            error={passwordErrors.password_confirmation}
            autoComplete="new-password"
            required
          />

          <div className="flex justify-end border-t border-line pt-5">
            <Button
              type="submit"
              icon={LockKeyhole}
              loading={changingPassword}
              disabled={changingPassword}
            >
              Modifier le mot de passe
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
