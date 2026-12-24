import { useEffect, useRef, useState } from "react";
import { Building2, CalendarDays, CalendarX, ChevronLeft, ChevronRight, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { getCenterAppointments, updateAppointmentStatus } from "../../api/appointments";
import { errorMessage, validationErrors } from "../../api/client";
import { recordDonation } from "../../api/donations";
import CancelCenterAppointmentModal from "../../components/appointments/CancelCenterAppointmentModal";
import CenterAppointmentItem from "../../components/appointments/CenterAppointmentItem";
import RecordDonationModal from "../../components/appointments/RecordDonationModal";
import Stagger, { StaggerItem } from "../../components/motion/Stagger";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Input from "../../components/ui/Input";
import Skeleton from "../../components/ui/Skeleton";
import { useAuth } from "../../context/auth";
import { formatTime } from "../../lib/format";

// « mercredi 9 décembre » : titre du jour affiché
const DAY_TITLE = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" });

// Bornes du champ date : évite de charger les dates intermédiaires de la saisie (« 0002-12-09 »)
const MIN_DATE = "2000-01-01";
const MAX_DATE = "2100-12-31";

/** Date complète « AAAA-MM-JJ » dans les bornes. */
function isValidDateParam(param) {
  return /^\d{4}-\d{2}-\d{2}$/.test(param) && param >= MIN_DATE && param <= MAX_DATE;
}

/** D79 : « AAAA-MM-JJ » en HEURE LOCALE (jamais toISOString(), qui passerait en UTC). */
function toDateParam(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** « AAAA-MM-JJ » → Date locale à minuit. */
function fromDateParam(param) {
  const [year, month, day] = param.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** Jour décalé de `delta` jours (gère les fins de mois et d'année). */
function shiftDateParam(param, delta) {
  const date = fromDateParam(param);
  date.setDate(date.getDate() + delta);
  return toDateParam(date);
}

/** « 1 confirmé » / « 2 confirmés ». */
function plural(count, singular, pluralForm) {
  return `${count} ${count > 1 ? pluralForm : singular}`;
}

/** US10 : toast après l'enregistrement, avec le stock réel renvoyé par Laravel. */
function donationToast(stock) {
  if (typeof stock?.blood_group !== "string" || typeof stock?.quantity !== "number") {
    return "Don enregistré.";
  }
  const group = stock.blood_group.replace("-", "−");
  return `Don enregistré. Stock ${group} : ${plural(stock.quantity, "poche", "poches")}.`;
}

/** Squelettes pendant le chargement. */
function AppointmentsSkeleton() {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">Chargement des rendez-vous…</span>
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index} className=" flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="space-y-2 sm:w-24">
            <Skeleton className="h-6 w-16" />
            <Skeleton className="h-4 w-12" />
          </div>
          <div className="flex flex-1 items-center gap-3">
            <Skeleton rounded="rounded-full" className="size-10" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
          <Skeleton className="h-9 w-40" />
        </Card>
      ))}
    </div>
  );
}

/**
 * Rendez-vous du centre (US7, D79 à D85 ; US10) : /responsable/rendez-vous et /personnel.
 * Données : GET /appointments?date=AAAA-MM-JJ (tableau trié par heure, annulés compris, centre de l'utilisateur).
 * Actions : PATCH /appointments/{id} { status: "confirme" | "annule" } ; Laravel prévient le donneur.
 * US10 : POST /donations { appointment_id, volume_ml } si can_record_donation === true
 *   → RDV « honore » (« Don effectué ») et une poche de plus dans le stock du groupe du donneur.
 * - D79 : jour précédent / aujourd'hui / jour suivant + saut direct ; date locale.
 *   (Laravel découpe les jours en UTC : seuls des créneaux entre 0 h et 1 h, heure locale, seraient
 *   rangés la veille — sans effet pour des créneaux de jour.)
 * - D80 : annulés masqués par défaut, bouton pour les afficher.
 * - D81 / D82 : boutons selon le statut et l'heure (dans CenterAppointmentItem) ; annulation confirmée.
 * - D83 : succès → ligne remplacée par la réponse ; 422 / 404 → message + rechargement ; réseau → message.
 * - D85 : résumé calculé sur TOUS les rendez-vous reçus, annulés compris, compteurs séparés.
 */
export default function CenterAppointments() {
  const { user } = useAuth();
  const centerId = user?.center_id;

  const [date, setDate] = useState(() => toDateParam(new Date()));
  const [dateInput, setDateInput] = useState(date); // texte du champ date, pendant la saisie
  const [now, setNow] = useState(() => new Date());
  const [status, setStatus] = useState("loading");
  const [appointments, setAppointments] = useState([]);
  const [attempt, setAttempt] = useState(0);
  const [showCancelled, setShowCancelled] = useState(false);
  const [pending, setPending] = useState(null); // { id, action: "confirme" | "annule" | "don" } ou null (affichage)
  const [cancelling, setCancelling] = useState(null); // rendez-vous dans la fenêtre d'annulation, ou null
  const [recording, setRecording] = useState(null); // US10 : rendez-vous dans la fenêtre « Enregistrer le don », ou null
  const [volumeError, setVolumeError] = useState(null); // US10 : erreur 422 de Laravel sur volume_ml
  const actionLock = useRef(false); // verrou immédiat : bloque un 2e clic avant le nouveau rendu

  // Chargement du jour choisi
  useEffect(() => {
    // Sans centre, on n'appelle pas l'API (même règle que Requests)
    if (!centerId) return undefined;

    let active = true;

    getCenterAppointments(date)
      .then((data) => {
        if (!active) return;
        setAppointments(data);
        setNow(new Date()); // heure de référence actualisée à chaque chargement
        setStatus("success");
      })
      .catch(() => {
        if (active) setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [date, attempt, centerId]);

  // Toutes les 60 s : les boutons disparaissent quand un créneau commence, sans recharger
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const reload = () => {
    setStatus("loading");
    setAttempt((n) => n + 1);
  };

  /** Change le jour affiché (boutons ou champ date). */
  const goTo = (param) => {
    if (!isValidDateParam(param)) return;
    setDateInput(param);
    if (param === date) return;
    setStatus("loading");
    setDate(param);
  };

  /** Champ date : on garde la saisie, et on ne charge que lorsqu'une date complète et plausible est tapée. */
  const handleDateInput = (event) => {
    const value = event.target.value;
    setDateInput(value);
    if (isValidDateParam(value)) goTo(value);
  };

  /** D83 : remplace la ligne par le rendez-vous renvoyé par Laravel. */
  const replaceAppointment = (updated) => {
    setAppointments((previous) =>
      previous.map((appointment) => (appointment.id === updated.id ? updated : appointment)),
    );
  };

  /**
   * Erreurs d'une action. 422 (statut ou créneau passé) et 404 (plus dans ce centre) :
   * la liste n'est plus à jour → message, fermeture de la fenêtre, rechargement.
   * Autres erreurs (réseau, 403…) : message seulement ; la fenêtre d'annulation reste ouverte.
   */
  const handleActionError = (error) => {
    const code = error.response?.status;
    if (code === 422 || code === 404) {
      toast.error(
        code === 422
          ? (validationErrors(error).status ?? errorMessage(error))
          : "Ce rendez-vous n'est plus disponible pour votre centre.",
      );
      setCancelling(null);
      reload();
    } else {
      toast.error(errorMessage(error));
    }
  };

  /** Envoie un changement de statut ; un seul à la fois (verrou + pending pour l'affichage). */
  const changeStatus = async (appointment, action, successLabel) => {
    if (actionLock.current) return;
    actionLock.current = true;
    setPending({ id: appointment.id, action });
    try {
      const updated = await updateAppointmentStatus(appointment.id, action);
      replaceAppointment(updated);
      if (action === "annule") setCancelling(null);
      toast.success(
        `Rendez-vous de ${formatTime(updated.starts_at)} ${successLabel}. Le donneur a été prévenu.`,
      );
    } catch (error) {
      handleActionError(error);
    } finally {
      actionLock.current = false;
      setPending(null);
    }
  };

  // D81 : confirmation directe ; D82 : annulation après la fenêtre de confirmation
  const handleConfirm = (appointment) => changeStatus(appointment, "confirme", "confirmé");
  const handleCancelConfirmed = (appointment) => changeStatus(appointment, "annule", "annulé");

  // US10 : ouverture et fermeture de la fenêtre « Enregistrer le don »
  const openRecording = (appointment) => {
    setVolumeError(null);
    setRecording(appointment);
  };

  const closeRecording = () => {
    setVolumeError(null);
    setRecording(null);
  };

  /**
   * US10 : POST /donations. Même verrou que les autres actions (un seul envoi à la fois).
   * Succès : Laravel ne renvoie pas le RDV ; d'après le contrat, il est « honore »
   *   et ne peut plus recevoir de don → mise à jour locale de ces deux champs.
   * 422 volume_ml : erreur sous le champ, fenêtre ouverte.
   * 422 appointment_id / 404 : message, fermeture et rechargement. Réseau : message, fenêtre ouverte.
   */
  const handleRecordDonation = async (appointment, volumeMl) => {
    if (actionLock.current) return;
    actionLock.current = true;
    setPending({ id: appointment.id, action: "don" });
    setVolumeError(null);
    try {
      const { stock } = await recordDonation(appointment.id, volumeMl);
      setAppointments((previous) =>
        previous.map((item) =>
          item.id === appointment.id
            ? { ...item, status: "honore", can_record_donation: false }
            : item,
        ),
      );
      setRecording(null);
      toast.success(donationToast(stock));
    } catch (error) {
      const code = error.response?.status;
      const fieldErrors = validationErrors(error);
      if (code === 422 && fieldErrors.volume_ml && !fieldErrors.appointment_id) {
        setVolumeError(fieldErrors.volume_ml);
      } else if (code === 422 || code === 404) {
        toast.error(
          code === 422
            ? (fieldErrors.appointment_id ?? errorMessage(error))
            : "Ce rendez-vous n'est plus disponible pour votre centre.",
        );
        setRecording(null);
        reload();
      } else {
        toast.error(errorMessage(error));
      }
    } finally {
      actionLock.current = false;
      setPending(null);
    }
  };

  // D85 : compteurs sur TOUS les rendez-vous reçus (annulés compris)
  const counts = { en_attente: 0, confirme: 0, honore: 0, annule: 0 };
  for (const appointment of appointments) {
    if (Object.hasOwn(counts, appointment.status)) counts[appointment.status] += 1;
  }
  const summary = [
    `${plural(appointments.length, "rendez-vous", "rendez-vous")} au total, annulés compris`,
    counts.en_attente > 0 && `${counts.en_attente} en attente`,
    counts.confirme > 0 && plural(counts.confirme, "confirmé", "confirmés"),
    counts.honore > 0 && plural(counts.honore, "don effectué", "dons effectués"),
    counts.annule > 0 && plural(counts.annule, "annulé", "annulés"),
  ]
    .filter(Boolean)
    .join(" · ");

  // D80 : annulés masqués par défaut
  const visible = showCancelled
    ? appointments
    : appointments.filter((appointment) => appointment.status !== "annule");

  const today = toDateParam(now);
  const isToday = date === today;
  const dayTitle = DAY_TITLE.format(fromDateParam(date));
  const loaded = status === "success";
  const busy = pending !== null;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-ink-900 lg:text-4xl">Rendez-vous</h1>
        <p className="mt-2 text-ink-500">
          {user?.center?.name
            ? `${user.center.name} · Confirmez, annulez les rendez-vous et enregistrez les dons.`
            : "Confirmez, annulez les rendez-vous et enregistrez les dons."}
        </p>
      </header>

      {!centerId && (
        <EmptyState
          icon={Building2}
          title="Aucun centre rattaché"
          description="Votre compte n'est rattaché à aucun centre : les rendez-vous ne peuvent pas être affichés."
        />
      )}

      {centerId && (
        <>
          {/* D79 : choix du jour */}
          <Card as="section" aria-label="Choix du jour" className=" space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-ink-900 first-letter:uppercase">
                {dayTitle}
                {isToday && <span className="ml-2 text-sm font-medium text-blood-600">Aujourd'hui</span>}
              </h2>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={ChevronLeft}
                  disabled={busy}
                  onClick={() => goTo(shiftDateParam(date, -1))}
                >
                  Jour précédent
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={CalendarDays}
                  disabled={busy || isToday}
                  onClick={() => goTo(today)}
                >
                  Aujourd'hui
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  onClick={() => goTo(shiftDateParam(date, 1))}
                >
                  Jour suivant
                  <ChevronRight aria-hidden="true" className="size-[18px]" />
                </Button>
              </div>
            </div>
            <Input
              type="date"
              label="Aller à une date"
              value={dateInput}
              min={MIN_DATE}
              max={MAX_DATE}
              disabled={busy}
              onChange={handleDateInput}
              className="max-w-xs"
            />
          </Card>

          {status === "loading" && <AppointmentsSkeleton />}

          {status === "error" && (
            <EmptyState
              icon={WifiOff}
              title="Impossible de charger les rendez-vous"
              description="Le service ne répond pas pour le moment. Vérifiez votre connexion, puis réessayez."
              actionLabel="Réessayer"
              onAction={reload}
            />
          )}

          {loaded && appointments.length === 0 && (
            <EmptyState
              icon={CalendarX}
              title="Aucun rendez-vous ce jour-là"
              description="Aucun donneur n'a réservé de créneau dans votre centre pour cette date."
            />
          )}

          {loaded && appointments.length > 0 && (
            <section aria-labelledby="appointments-list-title" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 id="appointments-list-title" className="sr-only">
                    Liste des rendez-vous
                  </h2>
                  {/* D85 : compteurs séparés, total annulés compris */}
                  <p className="text-sm text-ink-500" aria-live="polite">
                    {summary}
                  </p>
                </div>
                {counts.annule > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-pressed={showCancelled}
                    onClick={() => setShowCancelled((value) => !value)}
                  >
                    {showCancelled ? "Masquer les annulés" : `Afficher les annulés (${counts.annule})`}
                  </Button>
                )}
              </div>

              {visible.length === 0 ? (
                <EmptyState
                  icon={CalendarX}
                  title="Tous les rendez-vous de ce jour sont annulés"
                  description="Ils sont masqués. Vous pouvez les afficher pour les consulter."
                  actionLabel="Afficher les annulés"
                  onAction={() => setShowCancelled(true)}
                />
              ) : (
                <Stagger className="space-y-4">
                  {visible.map((appointment) => (
                    <StaggerItem key={appointment.id}>
                      <CenterAppointmentItem
                        appointment={appointment}
                        now={now}
                        pending={pending?.id === appointment.id ? pending.action : null}
                        disabled={busy && pending?.id !== appointment.id}
                        onConfirm={handleConfirm}
                        onCancel={setCancelling}
                        onRecordDonation={openRecording}
                      />
                    </StaggerItem>
                  ))}
                </Stagger>
              )}
            </section>
          )}
        </>
      )}

      <CancelCenterAppointmentModal
        appointment={cancelling}
        loading={pending?.action === "annule"}
        onClose={() => setCancelling(null)}
        onConfirm={handleCancelConfirmed}
      />

      {/* US10 : remontée à chaque ouverture → volume de 450 ml par défaut */}
      <RecordDonationModal
        key={recording?.id ?? "none"}
        appointment={recording}
        loading={pending?.action === "don"}
        serverError={volumeError}
        onClose={closeRecording}
        onConfirm={handleRecordDonation}
      />
    </div>
  );
}