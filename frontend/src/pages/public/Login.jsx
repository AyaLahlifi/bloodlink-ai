import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { errorMessage, validationErrors } from "../../api/client";
import logo from "../../assets/logo.png";
import { useAuth } from "../../context/auth";
import { homeFor } from "../../lib/roles";

/**
 * Connexion. Fonctionnelle mais volontairement sobre : le style final est celui de la maquette (Fati).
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
      // Retour à la page demandée avant la connexion, sinon à l'accueil de son rôle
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

  const canSubmit = form.email !== "" && form.password !== "" && !submitting;

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full max-w-sm space-y-5 rounded-card border border-line bg-white p-8 shadow-sm"
      >
        <div className="text-center">
          <img src={logo} alt="" className="mx-auto w-16" />
          <h1 className="mt-3 text-2xl font-extrabold">Connexion</h1>
        </div>

        <Field label="E-mail" error={errors.email}>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={update("email")}
            aria-invalid={Boolean(errors.email)}
            className="w-full rounded-lg border border-line px-3 py-2 focus-visible:outline-2 focus-visible:outline-blood-600"
          />
        </Field>

        <Field label="Mot de passe" error={errors.password}>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={update("password")}
            aria-invalid={Boolean(errors.password)}
            className="w-full rounded-lg border border-line px-3 py-2 focus-visible:outline-2 focus-visible:outline-blood-600"
          />
        </Field>

        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full rounded-lg bg-blood-600 py-2.5 font-semibold text-white hover:bg-blood-800 disabled:opacity-50"
        >
          {submitting ? "Connexion…" : "Se connecter"}
        </button>

        <p className="text-center text-sm text-ink-500">
          Pas encore de compte ?{" "}
          <Link
            to="/register"
            className="font-semibold text-blood-600 hover:underline"
          >
            Devenir donneur
          </Link>
        </p>
      </form>
    </main>
  );
}

/** Libellé + champ + message d'erreur de Laravel sous le champ. */
function Field({ label, error, children }) {
  const id = children.props.id;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-sm text-blood-600">{error}</p>}
    </div>
  );
}
