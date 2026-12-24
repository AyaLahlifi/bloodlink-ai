
import { useState } from "react";
import {
  BellOff,
  ClipboardList,
  Droplets,
  Heart,
  Inbox,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";

import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import BloodGroupPill from "../../components/ui/BloodGroupPill";
import StatusChip from "../../components/ui/StatusChip";
import UrgencyBadge from "../../components/ui/UrgencyBadge";
import NeedCard from "../../components/ui/NeedCard";
import StatCard from "../../components/ui/StatCard";
import Skeleton from "../../components/ui/Skeleton";
import EmptyState from "../../components/ui/EmptyState";
import Modal from "../../components/ui/Modal";

import FadeIn from "../../components/motion/FadeIn";
import Stagger, { StaggerItem } from "../../components/motion/Stagger";
import CountUp from "../../components/motion/CountUp";

const SAMPLE_NEEDS = [
  {
    id: 1,
    blood_group: "O+",
    quantity: 5,
    urgency: "24h",
    city: "Casablanca",
  },
  {
    id: 2,
    blood_group: "A-",
    quantity: 3,
    urgency: "48h",
    city: "Rabat",
  },
  {
    id: 3,
    blood_group: "B+",
    quantity: 1,
    urgency: "72h",
    city: "Casablanca",
  },
];

export default function DevUi() {
  const [email, setEmail] = useState("donneur@example.com");
  const [group, setGroup] = useState("O+");
  const [urgency, setUrgency] = useState("24h");
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [quantity, setQuantity] = useState("6");
  const [replay, setReplay] = useState(0);
  const [stock, setStock] = useState(182);

  return (
    <main className="min-h-screen bg-page p-6">
      <div className="mx-auto max-w-6xl space-y-8">
        <header>
          <h1 className="text-3xl font-bold text-ink-900">
            Vitrine des composants BloodLink
          </h1>
          <p className="mt-2 text-ink-500">
            Page de test des composants réutilisables.
          </p>
        </header>

        {/* Button */}
        <Card as="section" className="space-y-4">
          <h2 className="text-xl font-bold">Bouton (Button)</h2>

          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={() => toast.success("Bouton principal")}>
              Principal
            </Button>

            <Button
              variant="secondary"
              onClick={() => toast.info("Bouton secondaire")}
            >
              Secondaire
            </Button>

            <Button
              variant="ghost"
              onClick={() => toast.info("Bouton transparent")}
            >
              Transparent
            </Button>

            <Button size="sm">Petit</Button>

            <Button disabled>Désactivé</Button>

            <Button loading>Chargement</Button>

            <Button icon={Heart}>Avec icône</Button>
          </div>
        </Card>

        {/* Input */}
        <Card as="section" className="space-y-4">
          <h2 className="text-xl font-bold">Champ de saisie (Input)</h2>

          <div className="grid gap-4 md:grid-cols-2">
            <Input
              label="Adresse email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Votre email"
            />

            <Input
              label="Lieu"
              placeholder="Votre ville"
              error="Ce champ est obligatoire."
            />
          </div>

          <p className="text-sm text-ink-500">
            Valeur saisie : {email}
          </p>
        </Card>

        {/* Select */}
        <Card as="section" className="space-y-4">
          <h2 className="text-xl font-bold">
            Liste déroulante (Select)
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            <Select
              label="Groupe sanguin"
              value={group}
              onChange={setGroup}
              options={["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"]}
              placeholder="Choisir un groupe"
            />

            <Select
              label="Urgence"
              value={urgency}
              onChange={setUrgency}
              options={[
                { value: "24h", label: "Sous 24 h" },
                { value: "48h", label: "Sous 48 h" },
                { value: "72h", label: "Sous 72 h" },
              ]}
            />
          </div>
        </Card>

        {/* BloodGroupPill */}
        <Card as="section" className="space-y-4">
          <h2 className="text-xl font-bold">
            Pastille de groupe sanguin (BloodGroupPill)
          </h2>

          <div className="flex flex-wrap items-center gap-4">
            {["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map(
              (bloodGroup) => (
                <BloodGroupPill key={bloodGroup} group={bloodGroup} />
              )
            )}
          </div>

          <div className="flex items-center gap-4">
            <BloodGroupPill group="O+" size="lg" />
            <BloodGroupPill group="AB-" size="lg" />
          </div>
        </Card>

        {/* StatusChip */}
        <Card as="section" className="space-y-4">
          <h2 className="text-xl font-bold">
            Étiquette de statut (StatusChip)
          </h2>

          <div className="flex flex-wrap gap-3">
            <StatusChip status="suffisant" />
            <StatusChip status="faible" />
            <StatusChip status="critique" />
            <StatusChip status="ouverte" />
            <StatusChip status="satisfaite" />
            <StatusChip status="expiree" />
            <StatusChip status="annulee" />
          </div>
        </Card>

        {/* UrgencyBadge */}
        <Card as="section" className="space-y-4">
          <h2 className="text-xl font-bold">
            Badge de délai (UrgencyBadge)
          </h2>

          <div className="flex flex-wrap gap-3">
            <UrgencyBadge urgency="24h" />
            <UrgencyBadge urgency="48h" />
            <UrgencyBadge urgency="72h" />
          </div>
        </Card>

        {/* NeedCard */}
        <Card as="section" className="space-y-4">
          <h2 className="text-xl font-bold">
            Carte de besoin (NeedCard)
          </h2>

          <div className="grid gap-4 md:grid-cols-3">
            {SAMPLE_NEEDS.map((need) => (
              <NeedCard
                key={need.id}
                need={need}
                onReserve={() => toast.success("Réservation sélectionnée")}
              />
            ))}
          </div>
        </Card>

        {/* StatCard */}
        <Card as="section" className="space-y-4">
          <h2 className="text-xl font-bold">
            Carte de statistiques (StatCard)
          </h2>

          <div className="grid gap-4 md:grid-cols-3">
            <StatCard
              label="Stock total"
              value={182}
              caption="Poches disponibles"
              icon={Droplets}
            />

            <StatCard
              label="Demandes"
              value={45}
              caption="Demandes en cours"
              icon={ClipboardList}
            />

            <StatCard
              label="Alertes"
              value={8}
              caption="Nécessitent une attention"
              icon={TriangleAlert}
              alert
            />
          </div>
        </Card>

        {/* Skeleton */}
        <Card as="section" className="space-y-4">
          <h2 className="text-xl font-bold">
            Silhouette de chargement (Skeleton)
          </h2>

          <div className="space-y-4">
            {isLoading ? (
              <>
                <div className="flex items-center gap-4">
                  <Skeleton className="size-14" rounded="rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                </div>

                <Skeleton className="h-20 w-full" />
              </>
            ) : (
              <NeedCard need={SAMPLE_NEEDS[0]} />
            )}

            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsLoading(!isLoading)}
            >
              {isLoading ? "Afficher le contenu" : "Afficher le chargement"}
            </Button>
          </div>
        </Card>

        {/* EmptyState */}
        <Card as="section" className="space-y-4">
          <h2 className="text-xl font-bold">
            État vide (EmptyState)
          </h2>

          <EmptyState
            icon={Inbox}
            title="Aucune demande pour le moment"
            description="Les nouvelles demandes apparaîtront ici."
            actionLabel="Actualiser"
            onAction={() => toast.success("Actualisation")}
          />

          <EmptyState
            icon={BellOff}
            title="Aucune notification"
            description="Vous êtes à jour."
          />
        </Card>

        {/* Modal */}
        <Card as="section" className="space-y-4">
          <h2 className="text-xl font-bold">
            Fenêtre modale (Modal)
          </h2>

          <Button onClick={() => setIsModalOpen(true)}>
            Ouvrir la fenêtre
          </Button>

          <Modal
            open={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            title="Modifier le stock"
            footer={
              <>
                <Button
                  variant="secondary"
                  onClick={() => setIsModalOpen(false)}
                >
                  Annuler
                </Button>

                <Button
                  onClick={() => {
                    toast.success("Stock modifié");
                    setIsModalOpen(false);
                  }}
                >
                  Enregistrer
                </Button>
              </>
            }
          >
            <Input
              label="Quantité"
              type="number"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
          </Modal>
        </Card>

        {/* FadeIn */}
        <Card as="section" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">
              Apparition en fondu (FadeIn)
            </h2>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => setReplay(replay + 1)}
            >
              Rejouer l'animation
            </Button>
          </div>

          <div key={replay} className="grid gap-4 md:grid-cols-3">
            <FadeIn>
              <StatCard
                label="Délai 0 s"
                value={1}
                caption="Apparaît en premier"
              />
            </FadeIn>

            <FadeIn delay={0.1}>
              <StatCard
                label="Délai 0,1 s"
                value={2}
                caption="Apparaît ensuite"
              />
            </FadeIn>

            <FadeIn delay={0.2}>
              <StatCard
                label="Délai 0,2 s"
                value={3}
                caption="Apparaît en dernier"
              />
            </FadeIn>
          </div>
        </Card>

        {/* Stagger */}
        <Card as="section" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">
              Apparition en cascade (Stagger)
            </h2>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => setReplay(replay + 1)}
            >
              Rejouer l'animation
            </Button>
          </div>

          <p className="text-sm text-ink-500">
            8 éléments : l'animation en cascade est bien visible.
          </p>

          <Stagger
            key={`groups-${replay}`}
            className="flex flex-wrap gap-3"
          >
            {["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map(
              (bloodGroup) => (
                <StaggerItem key={bloodGroup}>
                  <BloodGroupPill group={bloodGroup} size="lg" />
                </StaggerItem>
              )
            )}
          </Stagger>

          <p className="text-sm text-ink-500">
            Exemple réel : la liste des besoins sur la page d'accueil.
          </p>

          <Stagger
            key={`needs-${replay}`}
            className="grid gap-4 md:grid-cols-3"
          >
            {SAMPLE_NEEDS.map((need) => (
              <StaggerItem key={need.id}>
                <NeedCard
                  need={need}
                  onReserve={() => toast.success("Réserver")}
                />
              </StaggerItem>
            ))}
          </Stagger>
        </Card>

        {/* CountUp */}
        <Card as="section" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">
              Compteur animé (CountUp)
            </h2>

            <div className="flex flex-wrap gap-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setReplay(replay + 1)}
              >
                Rejouer l'animation
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => setStock(stock + 25)}
              >
                Ajouter 25 poches
              </Button>
            </div>
          </div>

          <div
            key={`count-${replay}`}
            className="flex flex-wrap gap-8"
          >
            <p className="text-3xl font-extrabold text-ink-900">
              <CountUp value={stock} />
            </p>

            <p className="text-3xl font-extrabold text-ink-900">
              <CountUp value={4} />
            </p>

            <p className="text-3xl font-extrabold text-blood-600">
              <CountUp value={2} />
            </p>

            <p className="text-3xl font-extrabold text-ink-900">
              <CountUp value={1820} />
            </p>
          </div>
        </Card>
      </div>
    </main>
  );
}




     

