
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { HeartPulse, ShieldCheck, Eye, EyeOff } from "lucide-react";

import { errorMessage, validationErrors } from "../../api/client";
import logo from "../../assets/logo.png";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import { useAuth } from "../../context/auth";
import { homeFor } from "../../lib/roles";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const update = (field) => (event) => {
    setForm({ ...form, [field]: event.target.value });
  };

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
    form.email.trim() !== "" &&
    form.password !== "" &&
    !submitting;

  return (
    <main
      className="relative flex min-h-[700px] items-center justify-center overflow-hidden px-5 py-14 sm:py-20"
      style={{
        background: "#FFF4F6",
      }}
    >
      {/* Halo lumineux rose autour de la carte */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[620px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(255, 151, 180, 0.48) 0%, rgba(255, 190, 207, 0.30) 38%, rgba(255, 225, 233, 0.12) 62%, transparent 75%)",
          filter: "blur(35px)",
        }}
      />

      <div className="relative z-10 w-full max-w-md">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="w-full space-y-7 rounded-2xl border border-white bg-white p-7 shadow-[0_20px_60px_rgba(153,27,53,0.12)] sm:p-9"
        >
          {/* Logo et présentation */}
          <div className="text-center">
            <img
              src={logo}
              alt="BloodLink AI"
              className="mx-auto h-20 w-20 object-contain"
            />

            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-rose-100 bg-rose-50 px-4 py-2 text-xs font-semibold text-blood-600">
              <HeartPulse size={15} />
              Votre espace BloodLink AI
            </div>

            <h1 className="mt-5 text-3xl font-bold tracking-tight text-ink-900">
              Bon retour !
            </h1>

            <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-ink-500">
              Connectez-vous pour accéder à votre espace et continuer à sauver des vies.
            </p>
          </div>

          {/* Champs de connexion */}
          <div className="space-y-5">
            <Input
              label="Adresse e-mail"
              type="email"
              autoComplete="email"
              placeholder="exemple@email.com"
              value={form.email}
              onChange={update("email")}
              error={errors.email}
            />

            <div className="space-y-2">
              <Input
                label="Mot de passe"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Saisissez votre mot de passe"
                value={form.password}
                onChange={update("password")}
                error={errors.password}
                rightElement={
                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((previous) => !previous)
                    }
                    aria-label={
                      showPassword
                        ? "Masquer le mot de passe"
                        : "Afficher le mot de passe"
                    }
                    className="rounded-md p-2 text-ink-400 transition-colors hover:text-blood-600 focus-visible:outline-2 focus-visible:outline-blood-600"
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                }
              />

              <div className="flex justify-end">
                <Link
                  to="/mot-de-passe-oublie"
                  className="text-sm font-semibold text-blood-600 transition-colors hover:text-blood-800 hover:underline"
                >
                  Mot de passe oublié ?
                </Link>
              </div>
            </div>
          </div>

          {/* Bouton et inscription */}
          <div className="space-y-5">
            <Button
              type="submit"
              disabled={!canSubmit}
              className="w-full justify-center border-0 py-3.5 text-white shadow-md shadow-rose-600/20 transition-all hover:-translate-y-0.5 hover:shadow-lg"
              style={{
                background:
                  "linear-gradient(100deg, #b91c35 0%, #d52d43 55%, #ec667d 100%)",
              }}
            >
              {submitting ? "Connexion…" : "Se connecter"}
            </Button>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-rose-100" />
              <span className="text-xs font-medium text-ink-400">OU</span>
              <div className="h-px flex-1 bg-rose-100" />
            </div>

            <p className="text-center text-sm text-ink-500">
              Pas encore de compte ?{" "}
              <Link
                to="/register"
                className="font-bold text-blood-600 transition-colors hover:text-blood-800 hover:underline"
              >
                Créer un compte
              </Link>
            </p>
          </div>

          {/* Sécurité */}
          <div className="flex items-center justify-center gap-2 border-t border-rose-100 pt-5 text-xs text-ink-400">
            <ShieldCheck size={16} className="text-blood-600" />
            Connexion sécurisée à votre espace
          </div>
        </form>

        <p className="mt-6 text-center text-xs font-medium text-ink-500">
          BloodLink AI · Ensemble, pour la vie.
        </p>
      </div>
    </main>
  );
}
