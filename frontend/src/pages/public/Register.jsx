
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  compactPhone,
  isValidEmail,
  isValidMoroccanPhone,
  nameError,
} from "../../lib/accountValidation";
import { passwordStrength } from "../../lib/passwordStrength";
import { useCities, cityOptions } from "../../hooks/useCities";
import { errorMessage, validationErrors } from "../../api/client";
import logo from "../../assets/logo.png";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import PasswordInput from "../../components/ui/PasswordInput";
import PasswordStrength from "../../components/ui/PasswordStrength";
import Select from "../../components/ui/Select";
import { useAuth } from "../../context/auth";
import { homeFor } from "../../lib/roles";

const EMPTY_FORM = {
  name: "",
  email: "",
  password: "",
  password_confirmation: "",
  phone: "",
  city: "",
  blood_group: "",
  sex: "",
  birth_date: "",
};

const BLOOD_GROUPS = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map(
  (group) => ({
    value: group,
    label: group.replace("-", "−"),
  }),
);

const SEX_OPTIONS = [
  { value: "F", label: "Femme" },
  { value: "M", label: "Homme" },
];

const todayIso = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 10);
};

function validate(form) {
  const errors = {};

  const nameValidationError = nameError(form.name);
  if (nameValidationError) errors.name = nameValidationError;

  if (!form.email.trim()) {
    errors.email = "L'e-mail est obligatoire.";
  } else if (!isValidEmail(form.email)) {
    errors.email = "Adresse e-mail invalide.";
  }

  if (!form.password) {
    errors.password = "Le mot de passe est obligatoire.";
  } else if (!passwordStrength(form.password).valid) {
    errors.password = "Le mot de passe ne respecte pas tous les critères.";
  }

  if (!form.password_confirmation) {
    errors.password_confirmation = "Confirmez le mot de passe.";
  } else if (form.password_confirmation !== form.password) {
    errors.password_confirmation = "Les mots de passe ne correspondent pas.";
  }

  if (!form.phone.trim()) {
    errors.phone = "Le téléphone est obligatoire.";
  } else if (!isValidMoroccanPhone(form.phone)) {
    errors.phone = "Numéro marocain invalide (05, 06 ou 07).";
  }

  if (!form.city.trim()) {
    errors.city = "La ville est obligatoire.";
  } else if (form.city.trim().length > 100) {
    errors.city = "100 caractères maximum.";
  }

  if (!form.blood_group) {
    errors.blood_group = "Choisissez votre groupe sanguin.";
  }

  if (!form.sex) {
    errors.sex = "Indiquez votre sexe.";
  }

  if (!form.birth_date) {
    errors.birth_date = "La date de naissance est obligatoire.";
  } else if (form.birth_date >= todayIso()) {
    errors.birth_date = "La date doit être dans le passé.";
  }

  return errors;
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { status: citiesStatus, cities, retry } = useCities();

  const [form, setForm] = useState(EMPTY_FORM);
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const clientErrors = validate(form);
  const canSubmit = Object.keys(clientErrors).length === 0 && !submitting;
  const availableCities = cityOptions(cities, form.city);

  const update = (field) => (event) => {
    const value = event.target.value;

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
  });

  async function handleSubmit(event) {
    event.preventDefault();

    setTouched(
      Object.fromEntries(
        Object.keys(EMPTY_FORM).map((field) => [field, true]),
      ),
    );

    if (!canSubmit) return;

    setSubmitting(true);
    setServerErrors({});

    try {
      const user = await register({
        ...form,
        email: form.email.trim(),
        phone: compactPhone(form.phone),
        city: form.city.trim(),
        name: form.name.trim(),
      });

      toast.success(`Bienvenue, ${user.name}`);
      navigate(homeFor(user), { replace: true });
    } catch (error) {
      const fieldErrors = validationErrors(error);
      setServerErrors(fieldErrors);

      if (Object.keys(fieldErrors).length === 0) {
        toast.error(errorMessage(error));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex justify-center px-5 py-12 lg:py-16">
      <Card
        as="form"
        onSubmit={handleSubmit}
        noValidate
        className="w-full max-w-lg space-y-5"
      >
        <div className="text-center">
          <img src={logo} alt="" className="mx-auto w-16" />
          <h1 className="mt-3 text-2xl font-bold text-ink-900">
            Inscription
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            Créez votre compte donneur pour être alerté des besoins près de
            chez vous.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Input
            label="Nom complet"
            autoComplete="name"
            className="sm:col-span-2"
            {...fieldProps("name")}
          />

          <Input
            label="E-mail"
            type="email"
            autoComplete="email"
            className="sm:col-span-2"
            {...fieldProps("email")}
          />

          <div>
            <PasswordInput
              label="Mot de passe"
              autoComplete="new-password"
              aria-describedby="password-strength"
              {...fieldProps("password")}
            />
            <PasswordStrength
              id="password-strength"
              password={form.password}
              className="mt-2"
            />
          </div>

          <PasswordInput
            label="Confirmation du mot de passe"
            autoComplete="new-password"
            {...fieldProps("password_confirmation")}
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
              disabled={citiesStatus !== "success"}
              {...fieldProps("city")}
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
            label="Groupe sanguin"
            placeholder="Choisir"
            options={BLOOD_GROUPS}
            {...fieldProps("blood_group")}
          />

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
            className="sm:col-span-2"
            {...fieldProps("birth_date")}
          />
        </div>

        <Button type="submit" disabled={!canSubmit} className="w-full">
          {submitting ? "Inscription..." : "Créer mon compte"}
        </Button>

        <p className="text-center text-sm text-ink-500">
          Déjà un compte ?{" "}
          <Link
            to="/login"
            className="font-semibold text-blood-600 hover:underline"
          >
            Se connecter
          </Link>
        </p>
      </Card>
    </main>
  );
}
