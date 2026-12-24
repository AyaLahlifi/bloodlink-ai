import { useEffect, useRef, useState } from "react";
import { Building2, CalendarClock, Megaphone, Pencil, Plus, Trash2, WifiOff } from "lucide-react";
import { toast } from "sonner";
import {
  createCampaign,
  deleteCampaign,
  getCenterCampaigns,
  updateCampaign,
} from "../../api/campaigns";
import { errorMessage, validationErrors } from "../../api/client";
import CampaignCard from "../../components/campaigns/CampaignCard";
import CampaignFormModal from "../../components/campaigns/CampaignFormModal";
import DeleteCampaignModal from "../../components/campaigns/DeleteCampaignModal";
import Stagger, { StaggerItem } from "../../components/motion/Stagger";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import { useAuth } from "../../context/auth";

/** « AAAA-MM-JJ » en HEURE LOCALE (jamais toISOString(), qui passerait en UTC). */
function toDateParam(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** « Aucun créneau » / « 1 créneau » / « 3 créneaux » ; null si slots_count est absent. */
function slotsLabel(count) {
  if (typeof count !== "number") return null;
  if (count === 0) return "Aucun créneau";
  return count > 1 ? `${count} créneaux` : "1 créneau";
}

/** Squelettes pendant le chargement. */
function CampaignsSkeleton() {
  return (
    <div role="status" className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      <span className="sr-only">Chargement des campagnes…</span>
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index} className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <Skeleton className="size-14" />
            <Skeleton rounded="rounded-full" className="h-6 w-20" />
          </div>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-9 w-full" />
        </Card>
      ))}
    </div>
  );
}

/**
 * Campagnes du centre (T6) : /responsable/campagnes.
 * Données : GET /center/campaigns → [{ id, title, location, starts_on, ends_on, slots_count }]
 * (toutes les campagnes du centre, passées comprises, les plus récentes d'abord, sans center).
 * ⚠️ Ne pas confondre avec GET /campaigns, la route publique.
 * Actions (le centre n'est jamais envoyé, Laravel le prend du compte connecté) :
 * - créer : POST /campaigns { title, location, starts_on, ends_on } → toast « Campagne publiée » ;
 * - modifier : PATCH /campaigns/{id} avec les 4 champs → toast « Campagne modifiée » ;
 *   seulement si starts_on ≥ aujourd'hui (D2 : Laravel refuse une date de début passée) ;
 * - supprimer : DELETE /campaigns/{id} après confirmation (les créneaux sont conservés).
 * La liste est rechargée depuis Laravel après chaque succès. Un seul envoi à la fois (verrou).
 */
export default function CenterCampaigns() {
  const { user } = useAuth();
  const centerId = user?.center_id;

  const [today] = useState(() => toDateParam(new Date()));

  // Liste
  const [status, setStatus] = useState("loading");
  const [campaigns, setCampaigns] = useState([]);
  const [attempt, setAttempt] = useState(0);

  // Formulaire : null = fermé ; { campaign: null } = création ; { campaign } = modification
  const [formTarget, setFormTarget] = useState(null);
  const [formKey, setFormKey] = useState(0);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Suppression
  const [deleting, setDeleting] = useState(null);
  const [removing, setRemoving] = useState(false);

  const actionLock = useRef(false); // verrou immédiat : bloque un 2e envoi avant le nouveau rendu

  // Chargement des campagnes du centre
  useEffect(() => {
    // Sans centre, on n'appelle pas l'API (même règle que CenterAppointments et Slots)
    if (!centerId) return undefined;

    let active = true;

    getCenterCampaigns()
      .then((data) => {
        if (!active) return;
        setCampaigns(Array.isArray(data) ? data : []);
        setStatus("success");
      })
      .catch(() => {
        if (active) setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [attempt, centerId]);

  const reload = () => {
    setStatus("loading");
    setAttempt((n) => n + 1);
  };

  // Rafraîchit sans masquer la liste affichée (après une opération réussie)
  const refresh = () => setAttempt((n) => n + 1);

  const openForm = (campaign) => {
    setFormKey((n) => n + 1); // formulaire remis à zéro à chaque ouverture
    setFormErrors({});
    setFormTarget({ campaign });
  };

  const closeForm = () => {
    setFormErrors({});
    setFormTarget(null);
  };

  /** Création ou modification (les 4 champs sont toujours envoyés). */
  async function handleSave(data) {
    if (actionLock.current) return;
    actionLock.current = true;
    setSaving(true);
    setFormErrors({});

    const editing = formTarget?.campaign ?? null;

    try {
      if (editing) {
        await updateCampaign(editing.id, data);
        toast.success("Campagne modifiée");
      } else {
        await createCampaign(data);
        toast.success("Campagne publiée");
      }
      setFormTarget(null);
      refresh();
    } catch (error) {
      const code = error.response?.status;
      const fieldErrors = validationErrors(error);
      if (code === 422 && Object.keys(fieldErrors).length > 0) {
        setFormErrors(fieldErrors); // sous les champs ; la fenêtre reste ouverte
      } else if (editing && (code === 403 || code === 404)) {
        // Campagne d'un autre centre ou supprimée entre-temps : la liste n'est plus à jour
        toast.error(code === 404 ? "Cette campagne n'existe plus." : errorMessage(error));
        setFormTarget(null);
        reload();
      } else {
        toast.error(errorMessage(error)); // réseau… : la saisie est conservée
      }
    } finally {
      actionLock.current = false;
      setSaving(false);
    }
  }

  /** Suppression confirmée dans DeleteCampaignModal. */
  async function handleDelete(campaign) {
    if (!campaign || actionLock.current) return;
    actionLock.current = true;
    setRemoving(true);

    try {
      await deleteCampaign(campaign.id);
      toast.success("Campagne supprimée");
      setDeleting(null);
      refresh();
    } catch (error) {
      const code = error.response?.status;
      if (code === 404) {
        toast.error("Cette campagne n'existe plus.");
        setDeleting(null);
        reload();
      } else if (code === 403) {
        toast.error(errorMessage(error));
        setDeleting(null);
        reload();
      } else {
        toast.error(errorMessage(error)); // réseau… : la fenêtre reste ouverte
      }
    } finally {
      actionLock.current = false;
      setRemoving(false);
    }
  }

  const loaded = status === "success";
  const busy = saving || removing;
  const hasStartedCampaign = campaigns.some(
    (campaign) => typeof campaign.starts_on === "string" && campaign.starts_on < today,
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-ink-900 lg:text-4xl">Campagnes</h1>
          <p className="mt-2 text-ink-500">
            {user?.center?.name
              ? `${user.center.name} · Organisez les collectes de sang de votre centre.`
              : "Organisez les collectes de sang de votre centre."}
          </p>
        </div>
        {centerId && (
          <Button icon={Plus} onClick={() => openForm(null)} disabled={busy}>
            Nouvelle campagne
          </Button>
        )}
      </header>

      {!centerId && (
        <EmptyState
          icon={Building2}
          title="Aucun centre rattaché"
          description="Votre compte n'est rattaché à aucun centre : les campagnes ne peuvent pas être affichées."
        />
      )}

      {centerId && status === "loading" && <CampaignsSkeleton />}

      {centerId && status === "error" && (
        <EmptyState
          icon={WifiOff}
          title="Impossible de charger les campagnes"
          description="Le service ne répond pas pour le moment. Vérifiez votre connexion, puis réessayez."
          actionLabel="Réessayer"
          onAction={reload}
        />
      )}

      {centerId && loaded && campaigns.length === 0 && (
        <EmptyState
          icon={Megaphone}
          title="Aucune campagne pour votre centre"
          description="Publiez une collecte : elle apparaîtra sur la page publique des campagnes."
          actionLabel="Nouvelle campagne"
          onAction={() => openForm(null)}
        />
      )}

      {centerId && loaded && campaigns.length > 0 && (
        <>
          <Stagger className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {campaigns.map((campaign) => {
              // D2 : modification seulement si la campagne n'a pas commencé
              const editable =
                typeof campaign.starts_on === "string" && campaign.starts_on >= today;
              return (
                <StaggerItem key={campaign.id} className="h-full">
                  <CampaignCard
                    campaign={campaign}
                    today={today}
                    actions={
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm text-ink-500">
                          <CalendarClock aria-hidden="true" className="size-4" />
                          {slotsLabel(campaign.slots_count) ?? "—"}
                        </span>
                        <div className="flex gap-1">
                          {editable && (
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={Pencil}
                              disabled={busy}
                              onClick={() => openForm(campaign)}
                              aria-label={`Modifier la campagne ${campaign.title}`}
                            >
                              Modifier
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={Trash2}
                            disabled={busy}
                            onClick={() => setDeleting(campaign)}
                            aria-label={`Supprimer la campagne ${campaign.title}`}
                          >
                            Supprimer
                          </Button>
                        </div>
                      </div>
                    }
                  />
                </StaggerItem>
              );
            })}
          </Stagger>

          {hasStartedCampaign && (
            <p className="text-xs text-ink-500">
              Une campagne déjà commencée ne peut plus être modifiée ; vous pouvez la supprimer.
            </p>
          )}
        </>
      )}

      <CampaignFormModal
        key={formKey}
        open={formTarget !== null}
        campaign={formTarget?.campaign ?? null}
        today={today}
        loading={saving}
        serverErrors={formErrors}
        onSubmit={handleSave}
        onClose={closeForm}
      />

      <DeleteCampaignModal
        open={deleting !== null}
        campaign={deleting}
        loading={removing}
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}