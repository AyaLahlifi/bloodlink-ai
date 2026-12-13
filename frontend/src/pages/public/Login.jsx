
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { errorMessage, validationErrors } from "../../api/client";
import logo from "../../assets/logo.png";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import { useAuth } from "../../context/auth";
import { homeFor } from "../../lib/roles";

/**
 * Connexion (pas de maquette : décision D20, carte centrée dans le PublicLayout).
 * Le fonctionnement est celui du socle : appel à l'API, erreurs de Laravel sous les champs,
 * retour à la page demandée avant la connexion, sinon à l'espace du rôle.
 */
export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) =>
    setForm({ ...form, [field]: event.target.value });

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setErrors({});

    try {
      const user = await login(form.email, form.password);
      toast.success(`Bienvenue, ${user.name}`);
      navigate(location.state?.from ?? homeFor(user), { replace: true });
    } catch (error) {
      const fieldErrors = validationErrors(error);
      setErrors(fieldErrors);

      if (Object.keys(fieldErrors).length === 0) {
        toast.error(errorMessage(error));
      }
    } finally {
      setSubmitting(false);
    }
  }

  const canSubmit =
    form.email !== "" && form.password !== "" && !submitting;

  return (
    <main className="flex justify-center px-5 py-12 lg:py-16">
      <Card
        as="form"
        onSubmit={handleSubmit}
        noValidate
        className="w-full max-w-sm space-y-5"
      >
        <div className="text-center">
          <img src={logo} alt="" className="mx-auto w-16" />
          <h1 className="mt-3 text-2xl font-bold text-ink-900">
            Connexion
          </h1>
        </div>

        <Input
          label="E-mail"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={update("email")}
          error={errors.email}
        />

        <div className="space-y-2">
          <Input
            label="Mot de passe"
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={update("password")}
            error={errors.password}
          />

          <div className="text-right">
            <Link
              to="/mot-de-passe-oublie"
              className="text-sm font-semibold text-blood-600 hover:underline"
            >
              Mot de passe oublié ?
            </Link>
          </div>
        </div>

        <Button type="submit" disabled={!canSubmit} className="w-full">
          {submitting ? "Connexion…" : "Se connecter"}
        </Button>

        <p className="text-center text-sm text-ink-500">
          Pas encore de compte ?{" "}
          <Link
            to="/register"
            className="font-semibold text-blood-600 hover:underline"
          >
            Devenir donneur
          </Link>
        </p>
      </Card>
    </main>
  );
}
