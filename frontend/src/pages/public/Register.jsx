import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { errorMessage, validationErrors } from "../../api/client";
import logo from "../../assets/logo.png";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import { useAuth } from "../../context/auth";
import { homeFor } from "../../lib/roles";

// Champs attendus par POST /register (mêmes noms que le backend Laravel)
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

// D24 : valeur envoyée à Laravel ("O-") et texte affiché avec le vrai signe moins ("O−")
const BLOOD_GROUPS = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map((group) => ({
  value: group,
  label: group.replace("-", "−"),
}));

const SEX_OPTIONS = [
  { value: "F", label: "Femme" },
  { value: "M", label: "Homme" },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Date du jour au format AAAA-MM-JJ, dans le fuseau de l'utilisateur
const todayIso = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 10);
};

/** D21 : les mêmes règles que Laravel, vérifiées dans le navigateur avant l'envoi. */
function validate(form) {
  const errors = {};

  if (!form.name.trim()) errors.name = "Le nom complet est obligatoire.";
  else if (form.name.length > 255) errors.name = "255 caractères maximum.";

  if (!form.email.trim()) errors.email = "L'e-mail est obligatoire.";
  else if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = "Adresse e-mail invalide.";

  if (!form.password) errors.password = "Le mot de passe est obligatoire.";
  else if (form.password.length < 8) errors.password = "8 caractères minimum.";

  if (!form.password_confirmation) {
    errors.password_confirmation = "Confirmez le mot de passe.";
  } else if (form.password_confirmation !== form.password) {
    errors.password_confirmation = "Les mots de passe ne correspondent pas.";
  }

  if (!form.phone.trim()) errors.phone = "Le téléphone est obligatoire.";
  else if (form.phone.length > 20) errors.phone = "20 caractères maximum.";

  if (!form.city.trim()) errors.city = "La ville est obligatoire.";
  else if (form.city.length > 100) errors.city = "100 caractères maximum.";

  if (!form.blood_group) errors.blood_group = "Choisissez votre groupe sanguin.";

  if (!form.sex) errors.sex = "Indiquez votre sexe.";

  if (!form.birth_date) errors.birth_date = "La date de naissance est obligatoire.";
  else if (form.birth_date >= todayIso()) errors.birth_date = "La date doit être dans le passé.";

  return errors;
}

/**
 * Inscription d'un donneur (US1). Pas de maquette : décision D20, carte centrée dans le PublicLayout.
 * Validation dans le navigateur (D21), puis Laravel vérifie à nouveau (ex. e-mail déjà utilisé).
 * Le compte créé est toujours un donneur ; après l'inscription : toast et espace donneur (D23).
 */
export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const clientErrors = validate(form);
  const canSubmit = Object.keys(clientErrors).length === 0 && !submitting;

  const update = (field) => (event) => {
    setForm({ ...form, [field]: event.target.value });
    // Une erreur de Laravel disparaît dès qu'on corrige le champ
    if (serverErrors[field]) setServerErrors({ ...serverErrors, [field]: undefined });
  };

  // Erreur affichée : celle de Laravel en priorité, sinon la nôtre une fois le champ quitté
  const errorFor = (field) =>
    serverErrors[field] ?? (touched[field] ? clientErrors[field] : undefined);

  // Les props communes à chaque champ
  const fieldProps = (field) => ({
    value: form[field],
    onChange: update(field),
    onBlur: () => setTouched((previous) => ({ ...previous, [field]: true })),
    error: errorFor(field),
  });

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setServerErrors({});
    try {
      const user = await register(form);
      toast.success(`Bienvenue, ${user.name}`);
      navigate(homeFor(user), { replace: true }); // donneur → /donneur (D23)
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
      <Card as="form" onSubmit={handleSubmit} noValidate className="w-full max-w-lg space-y-5">
        <div className="text-center">
          <img src={logo} alt="" className="mx-auto w-16" />
          <h1 className="mt-3 text-2xl font-bold text-ink-900">Inscription</h1>
          <p className="mt-1 text-sm text-ink-500">
            Créez votre compte donneur pour être alerté des besoins près de chez vous.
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
          <Input
            label="Mot de passe"
            type="password"
            autoComplete="new-password"
            {...fieldProps("password")}
          />
          <Input
            label="Confirmation du mot de passe"
            type="password"
            autoComplete="new-password"
            {...fieldProps("password_confirmation")}
          />
          <Input label="Téléphone" type="tel" autoComplete="tel" {...fieldProps("phone")} />
          <Input label="Ville" autoComplete="address-level2" {...fieldProps("city")} />
          <Select
            label="Groupe sanguin"
            placeholder="Choisir"
            options={BLOOD_GROUPS}
            {...fieldProps("blood_group")}
          />
          <Select label="Sexe" placeholder="Choisir" options={SEX_OPTIONS} {...fieldProps("sex")} />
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
          {submitting ? "Inscription…" : "Créer mon compte"}
        </Button>

        <p className="text-center text-sm text-ink-500">
          Déjà un compte ?{" "}
          <Link to="/login" className="font-semibold text-blood-600 hover:underline">
            Se connecter
          </Link>
        </p>
      </Card>
    </main>
  );
}