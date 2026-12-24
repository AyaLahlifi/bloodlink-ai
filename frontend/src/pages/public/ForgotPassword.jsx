
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { errorMessage, validationErrors } from "../../api/client";
import { forgotPassword } from "../../api/auth";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setErrors({});

    try {
      const response = await forgotPassword(email);
      setMessage(response.message);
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

  return (
    <main className="flex justify-center px-5 py-12 lg:py-16">
      <Card className="w-full max-w-sm space-y-5">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-ink-900">
            Mot de passe oublié ?
          </h1>

          <p className="mt-2 text-sm text-ink-500">
            Saisissez votre adresse e-mail pour recevoir un lien de
            réinitialisation de votre mot de passe.
          </p>
        </div>

        {message ? (
          <div className="space-y-5">
            <p
              role="status"
              className="rounded-lg bg-green-50 p-4 text-sm text-green-800"
            >
              {message}
            </p>

            <Link
              to="/login"
              className="block text-center text-sm font-semibold text-blood-600 hover:underline"
            >
              Retour à la connexion
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <Input
              label="E-mail"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              error={errors.email}
            />

            <Button
              type="submit"
              disabled={!email.trim() || submitting}
              className="w-full"
            >
              {submitting ? "Envoi en cours…" : "Envoyer le lien"}
            </Button>

            <p className="text-center text-sm">
              <Link
                to="/login"
                className="font-semibold text-blood-600 hover:underline"
              >
                Retour à la connexion
              </Link>
            </p>
          </form>
        )}
      </Card>
    </main>
  );
}
