
import { useState } from "react";
import {
  BellOff,
  CalendarDays,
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

  return (
    <main className="mx-auto max-w-5xl space-y-8 p-6">
      <div>
        <h1 className="text-3xl font-bold text-ink-900">
          Vitrine des composants UI
        </h1>
        <p className="mt-2 text-ink-500">
          Page de test des composants réutilisables de BloodLink AI.
        </p>
      </div>

      {/* Test du composant Button */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">Button</h2>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => toast.success("Action principale")}>
            Primary
          </Button>

          <Button
            variant="secondary"
            onClick={() => toast.success("Action secondaire")}
          >
            Secondary
          </Button>

          <Button
            variant="ghost"
            onClick={() => toast.success("Action ghost")}
          >
            Ghost
          </Button>

          <Button size="sm">Small</Button>
          <Button disabled>Disabled</Button>
          <Button loading>Loading</Button>
          <Button icon={Heart}>Avec icône</Button>
        </div>
      </Card>

      {/* Test du composant Input */}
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
            label="Champ avec erreur"
            type="text"
            placeholder="Exemple"
            error="Ce champ est obligatoire."
          />
        </div>
      </Card>

      {/* Test du composant Select */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">Select</h2>

        <div className="grid gap-4 md:grid-cols-2">
          <Select
            label="Groupe sanguin"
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

      {/* Test du composant BloodGroupPill */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">BloodGroupPill</h2>

        <div className="flex flex-wrap items-center gap-4">
          {["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map(
            (bloodGroup) => (
              <BloodGroupPill key={bloodGroup} group={bloodGroup} />
            ),
          )}
        </div>

        <div className="flex items-center gap-4">
          <BloodGroupPill group="O+" size="lg" />
          <BloodGroupPill group="AB-" size="lg" />
        </div>
      </Card>

      {/* Test du composant StatusChip */}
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

      {/* Test du composant UrgencyBadge */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">UrgencyBadge</h2>

        <div className="flex flex-wrap gap-3">
          <UrgencyBadge urgency="24h" />
          <UrgencyBadge urgency="48h" />
          <UrgencyBadge urgency="72h" />
        </div>
      </Card>

      {/* Test du composant NeedCard */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">NeedCard</h2>

        <div className="grid gap-4 md:grid-cols-2">
          {SAMPLE_NEEDS.map((need) => (
            <NeedCard
              key={need.id}
              need={need}
              onReserve={(clicked) =>
                toast.success(
                  `Réserver : besoin n° ${clicked.id} (${clicked.blood_group})`,
                )
              }
            />
          ))}
        </div>

        <NeedCard need={SAMPLE_NEEDS[0]} className="max-w-sm" />
      </Card>

      {/* Test du composant StatCard */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">StatCard</h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Stock total"
            value={182}
            caption="poches disponibles"
            icon={Droplets}
          />

          <StatCard
            label="Demandes"
            value={4}
            caption="demandes en cours"
            icon={ClipboardList}
          />

          <StatCard
            label="RDV du jour"
            value={12}
            caption="donneurs attendus"
            icon={CalendarDays}
          />

          <StatCard
            label="Alertes"
            value={2}
            caption="stocks à surveiller"
            icon={TriangleAlert}
            alert
          />
        </div>

        <StatCard
          label="Test milliers"
          value={1820}
          caption="doit afficher 1 820"
          className="max-w-xs"
        />
      </Card>

      {/* Test du composant Skeleton */}
      <Card as="section" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Skeleton</h2>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsLoading(!isLoading)}
          >
            {isLoading
              ? "Simuler l'arrivée des données"
              : "Revenir au chargement"}
          </Button>
        </div>

        <div className="max-w-sm">
          {isLoading ? (
            <div role="status">
              <span className="sr-only">Chargement des besoins…</span>

              <Card className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <Skeleton rounded="rounded-full" className="size-14" />
                  <Skeleton rounded="rounded-full" className="h-6 w-20" />
                </div>

                <div className="flex items-end justify-between gap-3">
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-48" />
                    <Skeleton className="h-4 w-24" />
                  </div>

                  <Skeleton className="h-8 w-24" />
                </div>
              </Card>
            </div>
          ) : (
            <NeedCard
              need={SAMPLE_NEEDS[0]}
              onReserve={() => toast.success("Réserver")}
            />
          )}
        </div>
      </Card>

      {/* Test du composant EmptyState */}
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
    </main>
  );
}


