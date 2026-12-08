import { CircleAlert, CircleCheck } from "lucide-react";
import Card from "../ui/Card";

// Date du jour au format AAAA-MM-JJ, dans le fuseau de l'utilisateur
function todayIso() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 10);
}

// « 2026-09-26 » (date seule renvoyée par Laravel) → « 26/09/2026 », sans conversion de fuseau
function formatDate(value) {
  const [year, month, day] = String(value).split("-");
  return year && month && day ? `${day}/${month}/${year}` : String(value);
}

/**
 * Carte d'éligibilité du donneur (GET /my/eligibility).
 * - eligibility : { eligible, next_possible_date, last_donation_at } renvoyé par Laravel
 * Le titre dépend UNIQUEMENT de « eligible » (la raison d'une inéligibilité n'est pas devinée :
 * ce peut être le délai ou l'âge).
 * next_possible_date = dernier don + délai minimal : affichée comme un fait
 * (« le délai se termine / s'est terminé le … »), jamais comme une promesse de don.
 */
export default function EligibilityCard({ eligibility }) {
  const { eligible, next_possible_date: delayEnd, last_donation_at: lastDonation } = eligibility;
  const delayIsFuture = Boolean(delayEnd) && delayEnd > todayIso();

  const tone = eligible
    ? {
        icon: CircleCheck,
        circle: "bg-ok-50 text-ok-700",
        title: "Vous pouvez donner",
        detail: null,
      }
    : {
        icon: CircleAlert,
        circle: "bg-warn-50 text-warn-700",
        title: "Vous ne pouvez pas donner pour le moment",
        detail: "Rapprochez-vous de votre centre pour en savoir plus.",
      };

  const Icon = tone.icon;

  return (
    <Card as="section" aria-labelledby="eligibility-title">
      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className={`flex size-12 shrink-0 items-center justify-center rounded-full ${tone.circle}`}
        >
          <Icon className="size-6" />
        </span>
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium text-ink-500">Mon éligibilité</p>
          <h2 id="eligibility-title" className="text-xl font-bold text-ink-900">
            {tone.title}
          </h2>
          {tone.detail && <p className="text-sm text-ink-500">{tone.detail}</p>}
        </div>
      </div>

      <dl className="mt-5 space-y-1 border-t border-line pt-4 text-sm">
        <div className="flex flex-wrap gap-x-2">
          <dt className="text-ink-500">Dernier don :</dt>
          <dd className="text-ink-900">
            {lastDonation ? `le ${formatDate(lastDonation)}` : "aucun don enregistré"}
          </dd>
        </div>
        {delayEnd && (
          <div className="flex flex-wrap gap-x-2">
            <dt className="text-ink-500">Délai depuis le dernier don :</dt>
            <dd className="text-ink-900">
              {delayIsFuture
                ? `se termine le ${formatDate(delayEnd)}`
                : `terminé depuis le ${formatDate(delayEnd)}`}
            </dd>
          </div>
        )}
      </dl>

      <p className="mt-3 text-xs text-ink-500">
        Indication calculée par BloodLink. Votre aptitude au don est toujours confirmée au centre.
      </p>
    </Card>
  );
}