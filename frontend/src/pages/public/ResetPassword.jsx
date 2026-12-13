
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import { errorMessage, validationErrors } from "../../api/client";
import { resetPassword } from "../../api/auth";

import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import PasswordInput from "../../components/ui/PasswordInput";
import PasswordStrength from "../../components/ui/PasswordStrength";

import { passwordStrength } from "../../lib/passwordStrength";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token")?.trim() || "";
  const email = searchParams.get("email")?.trim() || "";

  const [form, setForm] = useState({
    password: "",
    password_confirmation: "",
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const invalidLink = !token || !email;

  const update = (field) => (event) => {
    const value = event.target.value;

    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: "",
    }));
  };

  async function handleSubmit(event) {
    event.preventDefault();

    const newErrors = {};

    if (!form.password) {
      newErrors.password = "Veuillez saisir un nouveau mot de passe.";
    } else if (!passwordStrength(form.password).valid) {
      newErrors.password =
        "Le mot de passe ne respecte pas les critères de sécurité.";
    }

    if (!form.password_confirmation) {
      newErrors.password_confirmation =
        "Veuillez confirmer votre nouveau mot de passe.";
    } else if (form.password !== form.password_confirmation) {
      newErrors.password_confirmation =
        "Les mots de passe ne correspondent pas.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSubmitting(true);
    setErrors({});

    try {
      const response = await resetPassword({
        token,
        email,
        password: form.password,
        password_confirmation: form.password_confirmation,
      });

      toast.success(response.message);
      navigate("/login", { replace: true });
    } catch (error) {
      const fieldErrors = validationErrors(error);
      setErrors(fieldErrors);

      if (fieldErrors.token) {
        toast.error(fieldErrors.token);
      } else if (Object.keys(fieldErrors).length === 0) {
        toast.error(errorMessage(error));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex justify-center px-5 py-12 lg:py-16">
      <Card className="w-full max-w-sm space-y-5">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-ink-900">
            Réinitialiser le mot de passe
          </h1>

          <p className="mt-2 text-sm text-ink-500">
            Choisissez un nouveau mot de passe pour votre compte.
          </p>
        </div>

        {invalidLink ? (
          <div className="space-y-4">
            <p className="text-sm text-red-600">
              Lien invalide. Le token ou l'adresse e-mail est manquant.
            </p>

            <Link
              to="/mot-de-passe-oublie"
              className="block text-center text-sm font-semibold text-blood-600 hover:underline"
            >
              Demander un nouveau lien
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <Input
              id="reset-email"
              label="E-mail"
              type="email"
              value={email}
              readOnly
              autoComplete="email"
              className="opacity-80"
            />

            <div className="space-y-2">
              <PasswordInput
                label="Nouveau mot de passe"
                autoComplete="new-password"
                value={form.password}
                onChange={update("password")}
                error={errors.password}
              />

              <PasswordStrength password={form.password} />
            </div>

            <PasswordInput
              label="Confirmer le nouveau mot de passe"
              autoComplete="new-password"
              value={form.password_confirmation}
              onChange={update("password_confirmation")}
              error={errors.password_confirmation}
            />

            {errors.token && (
              <div className="space-y-2">
                <p className="text-sm text-red-600">{errors.token}</p>

                <Link
                  to="/mot-de-passe-oublie"
                  className="text-sm font-semibold text-blood-600 hover:underline"
                >
                  Demander un nouveau lien
                </Link>
              </div>
            )}

            <Button
              type="submit"
              disabled={
                !form.password ||
                !form.password_confirmation ||
                submitting
              }
              className="w-full"
            >
              {submitting
                ? "Modification en cours…"
                : "Réinitialiser le mot de passe"}
            </Button>
          </form>
        )}
      </Card>
    </main>
  );
}
