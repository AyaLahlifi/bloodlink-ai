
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

  return (
    <main className="min-h-screen space-y-8 bg-page p-6">
      <div>
        <h1 className="text-3xl font-bold text-ink-900">
          Bibliothèque des composants UI
        </h1>
        <p className="mt-2 text-ink-500">
          Page de test des composants réutilisables de BloodLink AI.
        </p>
      </div>

      {/* Button */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">Button</h2>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => toast.success("Bouton principal cliqué")}>
            Primary
          </Button>

          <Button
            variant="secondary"
            onClick={() => toast.success("Bouton secondaire cliqué")}
          >
            Secondary
          </Button>

          <Button
            variant="ghost"
            onClick={() => toast.success("Bouton ghost cliqué")}
          >
            Ghost
          </Button>

          <Button size="sm">Small</Button>

          <Button icon={Heart}>Avec icône</Button>

          <Button loading>Chargement</Button>

          <Button disabled>Disabled</Button>
        </div>
      </Card>

      {/* Input */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">Input</h2>

        <div className="grid gap-4 md:grid-cols-2">
          <Input
            label="Adresse e-mail"
            type="email"
            placeholder="exemple@email.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />

          <Input
            label="Adresse e-mail avec erreur"
            type="email"
            defaultValue="email-invalide"
            error="Veuillez saisir une adresse e-mail valide."
          />
        </div>
      </Card>

      {/* Select */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">Select</h2>

        <div className="grid gap-4 md:grid-cols-2">
          <Select
            label="Groupe sanguin"
            placeholder="Choisir un groupe"
            options={["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"]}
            value={group}
            onChange={(event) => setGroup(event.target.value)}
          />

          <Select
            label="Urgence"
            options={[
              { value: "24h", label: "Sous 24 h" },
              { value: "48h", label: "Sous 48 h" },
              { value: "72h", label: "Sous 72 h" },
            ]}
            value={urgency}
            onChange={(event) => setUrgency(event.target.value)}
          />
        </div>
      </Card>

      {/* BloodGroupPill */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">BloodGroupPill</h2>

        <div className="flex flex-wrap items-center gap-4">
          {["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map(
            (bloodGroup) => (
              <BloodGroupPill key={bloodGroup} group={bloodGroup} />
            )
          )}
        </div>

        <div className="flex items-center gap-4">
          <BloodGroupPill group="O-" size="md" />
          <BloodGroupPill group="O-" size="lg" />
        </div>
      </Card>

      {/* StatusChip */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">StatusChip</h2>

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
        <h2 className="text-xl font-bold">UrgencyBadge</h2>

        <div className="flex flex-wrap gap-3">
          <UrgencyBadge urgency="24h" />
          <UrgencyBadge urgency="48h" />
          <UrgencyBadge urgency="72h" />
        </div>
      </Card>

      {/* NeedCard */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">NeedCard</h2>

        <div className="grid gap-4 md:grid-cols-3">
          {SAMPLE_NEEDS.map((need) => (
            <NeedCard
              key={need.id}
              need={need}
              onReserve={(selectedNeed) =>
                toast.success(
                  `Réservation du besoin ${selectedNeed.blood_group} à ${selectedNeed.city}`
                )
              }
            />
          ))}
        </div>

        <h3 className="font-semibold text-ink-900">
          Sans bouton de réservation
        </h3>

        <div className="max-w-sm">
          <NeedCard need={SAMPLE_NEEDS[0]} />
        </div>
      </Card>

      {/* StatCard */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">StatCard</h2>

        <div className="grid gap-4 md:grid-cols-3">
          <StatCard
            label="Stock total"
            value={182}
            caption="Poches disponibles"
            icon={Droplets}
          />

          <StatCard
            label="Demandes"
            value={24}
            caption="Demandes en cours"
            icon={ClipboardList}
          />

          <StatCard
            label="Alertes"
            value={8}
            caption="Stocks critiques"
            icon={TriangleAlert}
            alert
          />
        </div>
      </Card>

      {/* Skeleton */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">Skeleton</h2>

        <Button
          variant="secondary"
          onClick={() => setIsLoading((previous) => !previous)}
        >
          {isLoading ? "Afficher le contenu" : "Afficher le chargement"}
        </Button>

        {isLoading ? (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Skeleton rounded="rounded-full" className="size-14" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>

            <Skeleton className="h-20 w-full" />
          </div>
        ) : (
          <NeedCard need={SAMPLE_NEEDS[0]} />
        )}
      </Card>

      {/* EmptyState */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">EmptyState</h2>

        <div className="grid gap-4 md:grid-cols-2">
          <EmptyState
            icon={Inbox}
            title="Aucune demande pour le moment"
            description="Publiez une demande quand un stock passe sous son seuil."
            actionLabel="Publier une demande"
            onAction={() => toast.success("Ouverture du formulaire")}
          />

          <EmptyState
            icon={BellOff}
            title="Aucune alerte"
            description="Vous serez prévenu ici dès qu'un centre aura besoin de votre groupe sanguin."
          />
        </div>
      </Card>

      {/* Modal */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">Modal</h2>

        <Button
          variant="secondary"
          onClick={() => setIsModalOpen(true)}
        >
          Modifier le stock O−
        </Button>

        <Modal
          open={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Modifier le stock O−"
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
                  toast.success(
                    `Stock O− enregistré : ${quantity} poches`
                  );
                  setIsModalOpen(false);
                }}
              >
                Enregistrer
              </Button>
            </>
          }
        >
          <Input
            label="Quantité (poches)"
            type="number"
            min="0"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
        </Modal>
      </Card>

      {/* FadeIn */}
      <Card as="section" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">FadeIn</h2>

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
              caption="apparaît en premier"
            />
          </FadeIn>

          <FadeIn delay={0.1}>
            <StatCard
              label="Délai 0,1 s"
              value={2}
              caption="puis celle-ci"
            />
          </FadeIn>

          <FadeIn delay={0.2}>
            <StatCard
              label="Délai 0,2 s"
              value={3}
              caption="et enfin celle-là"
            />
          </FadeIn>
        </div>
      </Card>
    </main>
  );
}


     

