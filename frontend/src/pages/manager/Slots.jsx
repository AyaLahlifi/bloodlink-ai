import { useEffect, useRef, useState } from "react";
import {
  Building2,
  CalendarClock,
  CalendarPlus,
  Pencil,
  Trash2,
  Users,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import { getCenterCampaigns } from "../../api/campaigns";
import { errorMessage, validationErrors } from "../../api/client";
import { createSlot, deleteSlot, getCenterSlots, updateSlot } from "../../api/slots";
import Stagger, { StaggerItem } from "../../components/motion/Stagger";
import DeleteSlotModal from "../../components/slots/DeleteSlotModal";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import Skeleton from "../../components/ui/Skeleton";
import { useAuth } from "../../context/auth";
import { formatTime } from "../../lib/format";

// « jeudi 18 décembre » : titre de chaque jour de la liste
const DAY_TITLE = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" });

// Règles de Laravel (CenterSlotController)
const MIN_CAPACITY = 1;
const MAX_CAPACITY = 50;

const EMPTY_FORM = { date: "", start: "", end: "", capacity: "", campaign_id: "" };
const DATE_PARAM = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PARAM = /^\d{2}:\d{2}$/;

const pad = (value) => String(value).padStart(2, "0");

/** « AAAA-MM-JJ » en HEURE LOCALE (jamais toISOString(), qui passerait en UTC). */
function toDateParam(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** « HH:MM » en heure locale. */
function toTimeParam(date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** « AAAA-MM-JJ » → Date locale à minuit. */
function fromDateParam(param) {
  const [year, month, day] = param.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** Jour « AAAA-MM-JJ » + heure « HH:MM » saisis → Date locale. */
function toLocalDate(day, time) {
  const [year, month, date] = day.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(year, month - 1, date, hours, minutes, 0);
}

/**
 * Jour + heure saisis (heure locale) → « AAAA-MM-JJ HH:MM:00 » pour Laravel.
 * Laravel travaille en UTC (config/app.php) et renvoie ses dates en UTC, que format.js affiche en heure
 * locale : on envoie donc l'heure UTC équivalente, pour que le créneau s'affiche à l'heure saisie et
 * qu'une modification ne le décale pas. ⚠️ Si le backend passe un jour en « Africa/Casablanca »,
 * il faudra envoyer les composantes locales (getFullYear, getHours…) au lieu des composantes UTC.
 */
function toApiDateTime(day, time) {
  const date = toLocalDate(day, time);
  return (
    `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ` +
    `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:00`
  );
}

/** Places déjà prises (capacity - remaining), ou null si remaining est absent. */
function takenOf(slot) {
  return typeof slot.remaining === "number" && typeof slot.capacity === "number"
    ? Math.max(0, slot.capacity - slot.remaining)
    : null;
}

/** Formulaire prérempli avec un créneau existant (heures affichées en heure locale). */
function formFromSlot(slot) {
  const start = new Date(slot.starts_at);
  const end = new Date(slot.ends_at);
  const valid = !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime());
  return {
    date: valid ? toDateParam(start) : "",
    start: valid ? toTimeParam(start) : "",
    end: valid ? toTimeParam(end) : "",
    capacity: typeof slot.capacity === "number" ? String(slot.capacity) : "",
    campaign_id: slot.campaign?.id ? String(slot.campaign.id) : "",
  };
}

/** Créneaux groupés par jour local, dans l'ordre reçu (Laravel les trie déjà par date). */
function groupByDay(slots) {
  const groups = [];
  const byDay = new Map();
  for (const slot of slots) {
    const start = new Date(slot.starts_at);
    if (Number.isNaN(start.getTime())) continue;
    const key = toDateParam(start);
    if (!byDay.has(key)) {
      const group = { key, slots: [] };
      byDay.set(key, group);
      groups.push(group);
    }
    byDay.get(key).slots.push(slot);
  }
  return groups;
}

/** Campagnes dont les dates contiennent le jour choisi (règle de Laravel), comparées en chaînes « AAAA-MM-JJ ». */
function campaignsForDay(campaigns, day) {
  if (!DATE_PARAM.test(day)) return [];
  return campaigns.filter((campaign) => campaign.starts_on <= day && day <= campaign.ends_on);
}

/**
 * Vérifications avant l'envoi (Laravel reste la référence : ses erreurs 422 s'affichent sous les champs).
 * minCapacity : places déjà prises du créneau modifié (Laravel refuse une capacité plus petite).
 */
function validate(form, today, minCapacity) {
  const errors = {};

  if (!DATE_PARAM.test(form.date)) errors.date = "Choisissez une date.";
  else if (form.date < today) errors.date = "La date ne peut pas être passée.";

  if (!TIME_PARAM.test(form.start)) errors.start = "Indiquez l'heure de début.";
  if (!TIME_PARAM.test(form.end)) errors.end = "Indiquez l'heure de fin.";
  else if (!errors.start && form.end <= form.start) {
    errors.end = "La fin doit être après le début, le même jour.";
  }

  const capacity = form.capacity.trim();
  if (!capacity) {
    errors.capacity = "Indiquez le nombre de places.";
  } else if (
    !/^\d+$/.test(capacity) ||
    Number(capacity) < MIN_CAPACITY ||
    Number(capacity) > MAX_CAPACITY
  ) {
    errors.capacity = `Entre ${MIN_CAPACITY} et ${MAX_CAPACITY} places.`;
  } else if (minCapacity > 0 && Number(capacity) < minCapacity) {
    errors.capacity = `Ce créneau a déjà ${minCapacity} rendez-vous : au moins ${minCapacity} places.`;
  }

  return errors;
}

/** Squelettes pendant le chargement. */
function SlotsSkeleton() {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">Chargement des créneaux…</span>
      {Array.from({ length: 2 }, (_, index) => (
        <Card key={index} className="space-y-3">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </Card>
      ))}
    </div>
  );
}

/**
 * Créneaux du centre (T4) : /responsable/creneaux.
 * Données : GET /center/slots (créneaux À VENIR du centre, triés par date) et GET /center/campaigns
 * (choix facultatif de la campagne, filtré sur le jour choisi).
 * - Ajout : POST /slots { starts_at, ends_at, capacity, campaign_id? }.
 * - Modification : PATCH /slots/{id} avec starts_at, ends_at et capacity TOUJOURS envoyés
 *   (obligatoires côté Laravel) et campaign_id (null = sans campagne).
 * - Suppression : DELETE /slots/{id} après confirmation (DeleteSlotModal) ;
 *   422 (errors.slot) si le créneau a des rendez-vous → message de Laravel.
 * Le centre n'est jamais envoyé (Laravel le prend du compte connecté). Aucun créneau inventé :
 * la liste est rechargée depuis Laravel après chaque opération réussie.
 */
export default function Slots() {
  const { user } = useAuth();
  const centerId = user?.center_id;

  const [today] = useState(() => toDateParam(new Date()));

  // Liste des créneaux
  const [status, setStatus] = useState("loading");
  const [slots, setSlots] = useState([]);
  const [attempt, setAttempt] = useState(0);

  // Campagnes du centre (facultatives : un échec n'empêche pas d'ajouter un créneau)
  const [campaignsStatus, setCampaignsStatus] = useState("loading");
  const [campaigns, setCampaigns] = useState([]);

  // Formulaire (ajout, ou modification si editing n'est pas null)
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Suppression
  const [deleting, setDeleting] = useState(null);
  const [removing, setRemoving] = useState(false);

  const actionLock = useRef(false); // un seul envoi à la fois (ajout, modification ou suppression)
  const formRef = useRef(null);

  // Chargement des créneaux
  useEffect(() => {
    // Sans centre, on n'appelle pas l'API (même règle que CenterAppointments)
    if (!centerId) return undefined;

    let active = true;

    getCenterSlots()
      .then((data) => {
        if (!active) return;
        setSlots(Array.isArray(data) ? data : []);
        setStatus("success");
      })
      .catch(() => {
        if (active) setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [attempt, centerId]);

  // Chargement des campagnes du centre (une fois)
  useEffect(() => {
    if (!centerId) return undefined;

    let active = true;

    getCenterCampaigns()
      .then((data) => {
        if (!active) return;
        setCampaigns(Array.isArray(data) ? data : []);
        setCampaignsStatus("success");
      })
      .catch(() => {
        if (active) setCampaignsStatus("error");
      });

    return () => {
      active = false;
    };
  }, [centerId]);

  const reload = () => {
    setStatus("loading");
    setAttempt((n) => n + 1);
  };

  // Rafraîchit sans masquer la liste affichée (après une opération réussie)
  const refresh = () => setAttempt((n) => n + 1);

  const minCapacity = editing ? (takenOf(editing) ?? 0) : 0;
  const clientErrors = validate(form, today, minCapacity);

  // Campagnes proposées : celles du jour choisi, plus la campagne actuelle du créneau modifié
  const dayCampaigns = campaignsForDay(campaigns, form.date);
  const campaignOptions = [
    { value: "", label: "Aucune campagne" },
    ...dayCampaigns.map((campaign) => ({ value: String(campaign.id), label: campaign.title })),
  ];
  if (
    editing?.campaign?.id &&
    !campaignOptions.some((option) => option.value === String(editing.campaign.id))
  ) {
    campaignOptions.push({ value: String(editing.campaign.id), label: editing.campaign.title });
  }

  const update = (field) => (event) => {
    const value = event.target.value;
    setForm((previous) => {
      const next = { ...previous, [field]: value };
      // Changement de jour : la campagne choisie doit encore couvrir la nouvelle date
      if (
        field === "date" &&
        next.campaign_id !== "" &&
        !campaignsForDay(campaigns, value).some(
          (campaign) => String(campaign.id) === next.campaign_id,
        )
      ) {
        next.campaign_id = "";
      }
      return next;
    });
    setServerErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const errorFor = (field) =>
    serverErrors[field] ?? (touched[field] ? clientErrors[field] : undefined);

  const fieldProps = (field) => ({
    value: form[field],
    onChange: update(field),
    onBlur: () => setTouched((previous) => ({ ...previous, [field]: true })),
    error: errorFor(field),
    disabled: saving,
  });

  /** Remet le formulaire en mode ajout. keepDay : garde le jour, les places et la campagne. */
  const resetForm = (keepDay = false) => {
    setEditing(null);
    setForm((previous) =>
      keepDay
        ? {
            ...EMPTY_FORM,
            date: previous.date,
            capacity: previous.capacity,
            campaign_id: previous.campaign_id,
          }
        : EMPTY_FORM,
    );
    setTouched({});
    setServerErrors({});
  };

  const startEditing = (slot) => {
    setEditing(slot);
    setForm(formFromSlot(slot));
    setTouched({});
    setServerErrors({});
    // Sur mobile, le formulaire est sous la liste : on le fait apparaître
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    formRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  async function handleSubmit(event) {
    event.preventDefault();
    setTouched({ date: true, start: true, end: true, capacity: true });

    if (Object.keys(clientErrors).length > 0) return;

    // Début dans le futur (vérifié au moment de l'envoi, avec l'heure actuelle)
    if (toLocalDate(form.date, form.start) <= new Date()) {
      setServerErrors({ start: "L'heure de début doit être dans le futur." });
      return;
    }

    if (actionLock.current) return;
    actionLock.current = true;
    setSaving(true);
    setServerErrors({});

    const data = {
      starts_at: toApiDateTime(form.date, form.start),
      ends_at: toApiDateTime(form.date, form.end),
      capacity: Number(form.capacity),
    };

    try {
      if (editing) {
        // PATCH : les 3 champs obligatoires sont toujours envoyés ; null retire la campagne
        await updateSlot(editing.id, {
          ...data,
          campaign_id: form.campaign_id ? Number(form.campaign_id) : null,
        });
        toast.success("Créneau modifié");
        resetForm();
      } else {
        await createSlot({
          ...data,
          ...(form.campaign_id ? { campaign_id: Number(form.campaign_id) } : {}),
        });
        toast.success("Créneau ajouté");
        resetForm(true); // pratique pour ajouter plusieurs horaires le même jour
      }
      refresh();
    } catch (error) {
      const code = error.response?.status;
      const fieldErrors = validationErrors(error);
      if (code === 422 && Object.keys(fieldErrors).length > 0) {
        // Champs de Laravel → champs du formulaire
        setServerErrors({
          start: fieldErrors.starts_at,
          end: fieldErrors.ends_at,
          capacity: fieldErrors.capacity,
          campaign_id: fieldErrors.campaign_id,
        });
      } else if (editing && (code === 403 || code === 404)) {
        // Créneau d'un autre centre ou supprimé entre-temps : la liste n'est plus à jour
        toast.error(code === 404 ? "Ce créneau n'existe plus." : errorMessage(error));
        resetForm();
        reload();
      } else {
        toast.error(errorMessage(error)); // réseau… : la saisie est conservée
      }
    } finally {
      actionLock.current = false;
      setSaving(false);
    }
  }

  async function handleDelete(slot) {
    if (actionLock.current) return;
    actionLock.current = true;
    setRemoving(true);
    try {
      await deleteSlot(slot.id);
      toast.success("Créneau supprimé");
      setDeleting(null);
      if (editing?.id === slot.id) resetForm();
      refresh();
    } catch (error) {
      const code = error.response?.status;
      if (code === 422) {
        // Rendez-vous actifs : message de Laravel (errors.slot)
        toast.error(validationErrors(error).slot ?? errorMessage(error));
        setDeleting(null);
        reload();
      } else if (code === 403 || code === 404) {
        toast.error(code === 404 ? "Ce créneau n'existe plus." : errorMessage(error));
        setDeleting(null);
        if (editing?.id === slot.id) resetForm();
        reload();
      } else {
        toast.error(errorMessage(error)); // réseau… : la fenêtre reste ouverte
      }
    } finally {
      actionLock.current = false;
      setRemoving(false);
    }
  }

  const groups = groupByDay(slots);
  const loaded = status === "success";
  const busy = saving || removing;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-ink-900 lg:text-4xl">Créneaux</h1>
        <p className="mt-2 text-ink-500">
          {user?.center?.name
            ? `${user.center.name} · Ouvrez les horaires de don proposés aux donneurs.`
            : "Ouvrez les horaires de don proposés aux donneurs."}
        </p>
      </header>

      {!centerId && (
        <EmptyState
          icon={Building2}
          title="Aucun centre rattaché"
          description="Votre compte n'est rattaché à aucun centre : les créneaux ne peuvent pas être affichés."
        />
      )}

      {centerId && (
        <div className="grid items-start gap-6 lg:grid-cols-3">
          {/* Liste des créneaux à venir, groupés par jour */}
          <section aria-labelledby="slots-list-title" className="space-y-4 lg:col-span-2">
            <h2 id="slots-list-title" className="text-xl font-bold text-ink-900">
              Créneaux à venir
            </h2>

            {status === "loading" && <SlotsSkeleton />}

            {status === "error" && (
              <EmptyState
                icon={WifiOff}
                title="Impossible de charger les créneaux"
                description="Le service ne répond pas pour le moment. Vérifiez votre connexion, puis réessayez."
                actionLabel="Réessayer"
                onAction={reload}
              />
            )}

            {loaded && groups.length === 0 && (
              <EmptyState
                icon={CalendarClock}
                title="Aucun créneau à venir"
                description="Ajoutez un créneau avec le formulaire : il sera proposé aux donneurs."
              />
            )}

            {loaded && groups.length > 0 && (
              <Stagger className="space-y-4">
                {groups.map((group) => (
                  <StaggerItem key={group.key}>
                    <Card as="section" aria-labelledby={`day-${group.key}`} className="space-y-3">
                      <h3
                        id={`day-${group.key}`}
                        className="font-semibold text-ink-900 first-letter:uppercase"
                      >
                        {DAY_TITLE.format(fromDateParam(group.key))}
                      </h3>

                      <ul className="divide-y divide-line">
                        {group.slots.map((slot) => {
                          const taken = takenOf(slot);
                          const isEditing = editing?.id === slot.id;
                          return (
                            <li
                              key={slot.id}
                              className={`flex flex-wrap items-center justify-between gap-3 py-3 ${
                                isEditing ? "-mx-2 rounded-lg bg-blood-50 px-2" : ""
                              }`}
                            >
                              <div className="min-w-0 space-y-1">
                                <p className="font-medium text-ink-900">
                                  {formatTime(slot.starts_at)} – {formatTime(slot.ends_at)}
                                  {isEditing && (
                                    <span className="ml-2 text-xs font-semibold text-blood-600">
                                      En cours de modification
                                    </span>
                                  )}
                                </p>
                                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-500">
                                  <span className="inline-flex items-center gap-1">
                                    <Users aria-hidden="true" className="size-4" />
                                    {taken !== null
                                      ? `${taken} / ${slot.capacity} places prises`
                                      : `${slot.capacity} places`}
                                  </span>
                                  {slot.campaign?.title && (
                                    <span className="rounded-full bg-blood-50 px-2 py-0.5 text-xs font-semibold text-blood-600">
                                      {slot.campaign.title}
                                    </span>
                                  )}
                                </p>
                              </div>

                              <div className="flex gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  icon={Pencil}
                                  disabled={busy}
                                  onClick={() => startEditing(slot)}
                                  aria-label={`Modifier le créneau de ${formatTime(slot.starts_at)}`}
                                >
                                  Modifier
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  icon={Trash2}
                                  disabled={busy}
                                  onClick={() => setDeleting(slot)}
                                  aria-label={`Supprimer le créneau de ${formatTime(slot.starts_at)}`}
                                >
                                  Supprimer
                                </Button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </Card>
                  </StaggerItem>
                ))}
              </Stagger>
            )}
          </section>

          {/* Formulaire : ajout ou modification */}
          <div ref={formRef} className="scroll-mt-6">
            <Card
              as="form"
              onSubmit={handleSubmit}
              noValidate
              aria-labelledby="slot-form-title"
              className="space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 id="slot-form-title" className="text-xl font-bold text-ink-900">
                  {editing ? "Modifier le créneau" : "Ajouter un créneau"}
                </h2>
                {editing ? (
                  <Pencil aria-hidden="true" className="size-5 shrink-0 text-blood-600" />
                ) : (
                  <CalendarPlus aria-hidden="true" className="size-5 shrink-0 text-blood-600" />
                )}
              </div>

              <Input label="Date" type="date" min={today} {...fieldProps("date")} />

              <div className="grid grid-cols-2 gap-4">
                <Input label="Début" type="time" {...fieldProps("start")} />
                <Input label="Fin" type="time" {...fieldProps("end")} />
              </div>

              <Input
                label="Nombre de places"
                type="number"
                inputMode="numeric"
                min={Math.max(MIN_CAPACITY, minCapacity)}
                max={MAX_CAPACITY}
                step={1}
                {...fieldProps("capacity")}
              />
              {editing && minCapacity > 0 && (
                <p className="-mt-2 text-xs text-ink-500">
                  {minCapacity > 1
                    ? `${minCapacity} rendez-vous déjà pris sur ce créneau.`
                    : "1 rendez-vous déjà pris sur ce créneau."}
                </p>
              )}

              <div className="space-y-1">
                <Select
                  label="Campagne (facultatif)"
                  options={campaignOptions}
                  {...fieldProps("campaign_id")}
                  disabled={saving || campaignsStatus !== "success"}
                />
                {campaignsStatus === "error" && (
                  <p className="text-xs text-ink-500">
                    Les campagnes n'ont pas pu être chargées : le créneau sera enregistré sans
                    changement de campagne possible.
                  </p>
                )}
                {campaignsStatus === "success" && form.date && dayCampaigns.length === 0 && (
                  <p className="text-xs text-ink-500">Aucune campagne de votre centre ce jour-là.</p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Button type="submit" disabled={saving} aria-busy={saving} className="w-full">
                  {saving
                    ? "Enregistrement…"
                    : editing
                      ? "Enregistrer les modifications"
                      : "Ajouter le créneau"}
                </Button>
                {editing && (
                  <Button
                    variant="secondary"
                    disabled={saving}
                    onClick={() => resetForm()}
                    className="w-full"
                  >
                    Annuler la modification
                  </Button>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      <DeleteSlotModal
        slot={deleting}
        loading={removing}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}