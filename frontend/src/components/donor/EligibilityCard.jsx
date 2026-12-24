import {
  CircleAlert,
  CircleCheck,
  HeartHandshake,
  CalendarClock,
} from "lucide-react";
import Card from "../ui/Card";

function formatDate(value) {
  if (!value) return "";

  const [year, month, day] = String(value).slice(0, 10).split("-");

  return year && month && day
    ? `${day}/${month}/${year}`
    : String(value);
}

function getReasonMessage(reason, nextPossibleDate) {
  switch (reason) {
    case "delai":
      return nextPossibleDate
        ? `Vous pourrez réserver un don à partir du ${formatDate(nextPossibleDate)}.`
        : "Vous devez respecter un délai d'attente avant votre prochain don.";

    case "age":
      return "Votre âge ne permet actuellement pas de donner du sang. Contactez votre centre pour obtenir plus d'informations.";

    case "profil":
      return "Certaines informations de votre profil doivent être complétées ou vérifiées avant de pouvoir réserver.";

    default:
      return "Vous ne pouvez pas réserver un don actuellement. Rapprochez-vous de votre centre pour obtenir plus d'informations sur votre situation.";
  }
}

export default function EligibilityCard({ eligibility }) {
  const {
    eligible,
    reason,
    next_possible_date: nextPossibleDate,
    last_donation_at: lastDonation,
  } = eligibility ?? {};

  const isEligible =
    reason !== undefined ? reason === null : eligible === true;

  const Icon = isEligible ? CircleCheck : CircleAlert;

  return (
    <Card as="section" aria-labelledby="eligibility-title">
      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className={`flex size-12 shrink-0 items-center justify-center rounded-full ${
            isEligible
              ? "bg-ok-50 text-ok-700"
              : "bg-warn-50 text-warn-700"
          }`}
        >
          <Icon className="size-6" />
        </span>

        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium text-ink-500">
            Mon éligibilité
          </p>

          <h2 id="eligibility-title" className="text-xl font-bold text-ink-900">
            {isEligible
              ? "Vous pouvez donner"
              : "Vous ne pouvez pas donner pour le moment"}
          </h2>

          {!isEligible && (
            <p className="text-sm leading-relaxed text-ink-500">
              {getReasonMessage(reason, nextPossibleDate)}
            </p>
          )}
        </div>
      </div>

      {!isEligible && (
        <div className="mt-4 flex items-start gap-3 rounded-xl bg-blood-50 p-4">
          <HeartHandshake
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-blood-600"
          />

          <p className="text-sm leading-relaxed text-ink-700">
            Même si vous ne pouvez pas donner pour le moment, vous pouvez
            toujours aider en partageant les besoins en sang et les campagnes
            de don avec votre entourage.
          </p>
        </div>
      )}

      <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
        <div className="flex flex-wrap gap-x-2">
          <dt className="text-ink-500">Dernier don :</dt>
          <dd className="text-ink-900">
            {lastDonation
              ? `le ${formatDate(lastDonation)}`
              : "aucun don enregistré"}
          </dd>
        </div>

        {nextPossibleDate && (
          <div className="flex flex-wrap items-center gap-x-2">
            <dt className="flex items-center gap-1.5 text-ink-500">
              <CalendarClock aria-hidden="true" className="size-4" />
              Prochaine date possible :
            </dt>

            <dd className="font-medium text-ink-900">
              {formatDate(nextPossibleDate)}
            </dd>
          </div>
        )}
      </dl>

      <p className="mt-3 text-xs text-ink-500">
        Indication calculée par BloodLink. Votre aptitude au don est toujours
        confirmée au centre.
      </p>
    </Card>
  );
}