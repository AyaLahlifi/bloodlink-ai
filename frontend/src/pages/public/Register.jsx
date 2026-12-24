
import { useState } from "react";
import { BellRing, CalendarCheck, Droplet } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  compactPhone,
  isValidEmail,
  isValidMoroccanPhone,
} from "../../lib/accountValidation";
import { passwordStrength } from "../../lib/passwordStrength";
import { useCities, cityOptions } from "../../hooks/useCities";
import { errorMessage, validationErrors } from "../../api/client";
import logo from "../../assets/logo.png";
import HeroIllustration from "../../components/home/HeroIllustration";
import FadeIn from "../../components/motion/FadeIn";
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

const BENEFITS = [
  {
    icon: BellRing,
    text: "Une alerte quand votre groupe sanguin est recherché près de chez vous.",
  },
  {
    icon: CalendarCheck,
    text: "La réservation d'un créneau de don en quelques clics.",
  },
  {
    icon: Droplet,
    text: "L'historique de vos dons et la date de votre prochain don possible.",
  },
];

const LEGEND =
  "mb-4 flex items-center gap-2 text-sm font-bold tracking-wide text-blood-700";

const todayIso = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 10);
};

function validate(form) {
  const errors = {};

  if (!form.name.trim()) errors.name = "Le nom complet est obligatoire.";
  else if (form.name.trim().length > 255) {
    errors.name = "255 caractères maximum.";
  }

  if (!form.email.trim()) errors.email = "L'e-mail est obligatoire.";
  else if (!isValidEmail(form.email)) {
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

  if (!form.city.trim()) errors.city = "La ville est obligatoire.";
  else if (form.city.trim().length > 100) {
    errors.city = "100 caractères maximum.";
  }

  if (!form.blood_group) {
    errors.blood_group = "Choisissez votre groupe sanguin.";
  }

  if (!form.sex) errors.sex = "Indiquez votre sexe.";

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
      setServerErrors((previous) => ({ ...previous, [field]: undefined }));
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
      Object.fromEntries(Object.keys(EMPTY_FORM).map((field) => [field, true])),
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
    <main className="min-h-[calc(100vh-5rem)] bg-rose-50 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <div className="mx-auto grid max-w-7xl items-start gap-6 lg:grid-cols-[5fr_7fr] lg:gap-10">
        {/* Panneau de présentation */}
        <FadeIn className="lg:sticky lg:top-8">
          <aside
            aria-label="Pourquoi devenir donneur"
            className="relative flex flex-col overflow-hidden rounded-card border border-rose-200 bg-linear-to-br from-rose-100 via-red-50 to-rose-200 p-6 text-ink-900 shadow-sm sm:p-8 lg:min-h-[680px] lg:justify-between lg:p-10"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full border-[35px] border-blood-600/10"
            />

            <div className="relative z-10">
              <div className="flex items-center gap-3">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
                  <img src={logo} alt="" className="w-9" />
                </span>
                <div>
                  <p className="text-lg font-extrabold tracking-tight text-ink-900">
                    BloodLink AI
                  </p>
                  <p className="text-xs text-ink-600">
                    Ensemble, sauvons des vies
                  </p>
                </div>
              </div>

              <div className="mt-8 lg:mt-16">
                <span className="inline-flex items-center gap-2 rounded-full border border-blood-600/15 bg-white/70 px-3 py-1.5 text-xs font-semibold text-blood-700">
                  <Droplet className="size-3.5" />
                  Devenir donneur
                </span>

                <h2 className="mt-5 max-w-lg text-3xl leading-tight font-extrabold tracking-tight text-ink-900 sm:text-4xl lg:text-5xl">
                  Un don peut sauver{" "}
                  <span className="text-blood-700">trois vies.</span>
                </h2>

                <p className="mt-5 max-w-md text-sm leading-7 text-ink-700 sm:text-base">
                  Créez votre compte donneur et rejoignez une communauté
                  solidaire. Chaque geste compte.
                </p>
              </div>

              <ul className="mt-9 hidden space-y-5 text-sm lg:block">
                {BENEFITS.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/80 bg-white/75 text-blood-700 shadow-sm"
                    >
                      <Icon className="size-5" />
                    </span>
                    <span className="pt-1.5 leading-6 text-ink-700">
                      {text}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative z-10 mt-6 hidden overflow-hidden rounded-2xl border border-white/70 bg-white p-4 shadow-sm lg:block">
              <HeroIllustration className="mx-auto max-h-52" />
            </div>

            <p className="relative z-10 mt-5 hidden text-xs text-ink-600 lg:block">
              BloodLink AI · La solidarité au service de la vie
            </p>
          </aside>
        </FadeIn>

        {/* Formulaire d'inscription */}
        <FadeIn delay={0.08}>
          <div className="mx-auto w-full max-w-xl">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3 px-1">
              <div>
                <p className="text-xs font-bold tracking-widest text-blood-600 uppercase">
                  Rejoignez-nous
                </p>
                <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">
                  Créer votre compte
                </h1>
                <p className="mt-2 text-sm text-ink-500">
                  Renseignez vos informations pour commencer.
                </p>
              </div>

              <p className="text-sm text-ink-500">
                Déjà inscrit ?{" "}
                <Link
                  to="/login"
                  className="font-bold text-blood-600 transition-colors hover:text-blood-800 hover:underline"
                >
                  Se connecter
                </Link>
              </p>
            </div>

            <Card
              as="form"
              onSubmit={handleSubmit}
              noValidate
              className="space-y-7 border border-line/80 bg-white shadow-sm sm:p-8"
            >
              <fieldset className="min-w-0">
                <legend className={LEGEND}>
                  <span className="flex size-7 items-center justify-center rounded-lg bg-blood-50 text-xs font-extrabold text-blood-700">
                    1
                  </span>
                  Vos informations
                </legend>

                <div className="space-y-4">
                  <Input
                    label="Nom complet"
                    autoComplete="name"
                    {...fieldProps("name")}
                  />

                  <Input
                    label="E-mail"
                    type="email"
                    autoComplete="email"
                    {...fieldProps("email")}
                  />
                </div>
              </fieldset>

              <div className="h-px bg-line" />

              <fieldset className="min-w-0">
                <legend className={LEGEND}>
                  <span className="flex size-7 items-center justify-center rounded-lg bg-blood-50 text-xs font-extrabold text-blood-700">
                    2
                  </span>
                  Sécurité
                </legend>

                <div className="space-y-4">
                  <div>
                    <PasswordInput
                      label="Mot de passe"
                      autoComplete="new-password"
                      {...fieldProps("password")}
                    />
                    <PasswordStrength
                      password={form.password}
                      className="mt-2"
                    />
                  </div>

                  <PasswordInput
                    label="Confirmation du mot de passe"
                    autoComplete="new-password"
                    {...fieldProps("password_confirmation")}
                  />
                </div>
              </fieldset>

              <div className="h-px bg-line" />

              <fieldset className="min-w-0">
                <legend className={LEGEND}>
                  <span className="flex size-7 items-center justify-center rounded-lg bg-blood-50 text-xs font-extrabold text-blood-700">
                    3
                  </span>
                  Coordonnées
                </legend>

                <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                  <Input
                    label="Téléphone"
                    type="tel"
                    placeholder="06 12 34 56 78"
                    autoComplete="tel"
                    {...fieldProps("phone")}
                  />

                  <div className="min-w-0">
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
                      <div className="mt-2 rounded-lg bg-blood-50 p-3">
                        <p className="text-sm text-blood-700">
                          Impossible de charger les villes.
                        </p>
                        <button
                          type="button"
                          onClick={retry}
                          className="mt-1 text-sm font-bold text-blood-700 underline underline-offset-2 hover:text-blood-800"
                        >
                          Réessayer
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </fieldset>

              <div className="h-px bg-line" />

              <fieldset className="min-w-0">
                <legend className={LEGEND}>
                  <span className="flex size-7 items-center justify-center rounded-lg bg-blood-50 text-xs font-extrabold text-blood-700">
                    4
                  </span>
                  Profil de donneur
                </legend>

                <div className="grid min-w-0 gap-4 sm:grid-cols-2">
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

                  <div className="sm:col-span-2">
                    <Input
                      label="Date de naissance"
                      type="date"
                      max={todayIso()}
                      autoComplete="bday"
                      {...fieldProps("birth_date")}
                    />
                  </div>
                </div>
              </fieldset>

              <div className="space-y-4 border-t border-line pt-6">
                <Button
                  type="submit"
                  disabled={!canSubmit}
                  className="w-full"
                >
                  {submitting ? "Inscription..." : "Créer mon compte"}
                </Button>

                <p className="text-center text-xs leading-5 text-ink-500">
                  Vos données servent à vous proposer des dons compatibles.
                </p>
              </div>
            </Card>

            <p className="mt-5 text-center text-xs text-ink-500">
              En rejoignant BloodLink AI, vous participez à une initiative
              solidaire.
            </p>
          </div>
        </FadeIn>
      </div>
    </main>
  );
}
