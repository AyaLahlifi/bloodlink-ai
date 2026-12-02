
import { useState } from "react";
import {
  CalendarDays,
  ClipboardList,
  Droplets,
  Heart,
  Send,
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

// Faux besoins au format de GET /needs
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

/**
 * Vitrine des composants (visible seulement en développement, sur /dev/ui).
 * Chaque nouveau composant de components/ui/ est ajouté ici pour le tester.
 */
export default function DevUi() {
  const [email, setEmail] = useState("");
  const [group, setGroup] = useState("");
  const [urgency, setUrgency] = useState("24h");
  const [isLoading, setIsLoading] = useState(true);

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-6 py-10">
      <h1 className="text-3xl font-extrabold">Composants UI</h1>

      {/* Test du composant Button */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">Button</h2>

        <div className="flex flex-wrap items-center gap-3">
          <Button icon={Heart}>Devenir donneur</Button>
          <Button variant="secondary">Voir les besoins urgents</Button>
          <Button variant="ghost">Modifier</Button>
          <Button size="sm">Réserver</Button>
          <Button icon={Send} loading>
            Publier
          </Button>
          <Button disabled>Désactivé</Button>
        </div>
      </Card>

      {/* Test du composant Input */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">Input</h2>

        <Input
          label="E-mail"
          type="email"
          placeholder="nom@exemple.ma"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />

        <Input
          label="Quantité"
          type="number"
          error="La quantité doit être au moins 1."
        />
      </Card>

      {/* Test du composant Select */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">Select</h2>

        <div className="grid gap-4 md:grid-cols-2">
          <Select
            label="Groupe"
            placeholder="Choisir un groupe"
            options={["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"]}
            value={group}
            onChange={(event) => setGroup(event.target.value)}
          />

          <Select
            label="Délai"
            options={[
              { value: "24h", label: "Sous 24 h" },
              { value: "48h", label: "Sous 48 h" },
              { value: "72h", label: "Sous 72 h" },
            ]}
            value={urgency}
            onChange={(event) => setUrgency(event.target.value)}
          />

          <Select
            label="Lieu"
            options={["Casablanca", "Rabat"]}
            error="Le lieu est obligatoire."
          />
        </div>

        <p className="text-sm text-ink-500">
          Valeurs choisies : groupe = « {group || "aucun"} », délai = « {urgency} »
        </p>
      </Card>

      {/* Test du composant BloodGroupPill */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">BloodGroupPill</h2>

        <p className="text-sm text-ink-500">
          Taille md (tableau des stocks)
        </p>

        <div className="flex flex-wrap items-center gap-3">
          {["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map((group) => (
            <BloodGroupPill key={group} group={group} />
          ))}
        </div>

        <p className="text-sm text-ink-500">
          Taille lg (cartes de besoin)
        </p>

        <div className="flex flex-wrap items-center gap-3">
          {["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"].map((group) => (
            <BloodGroupPill key={group} group={group} size="lg" />
          ))}
        </div>
      </Card>

      {/* Test du composant StatusChip */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">StatusChip</h2>

        <p className="text-sm text-ink-500">Niveaux de stock</p>

        <div className="flex flex-wrap items-center gap-3">
          {["suffisant", "faible", "critique"].map((status) => (
            <StatusChip key={status} status={status} />
          ))}
        </div>

        <p className="text-sm text-ink-500">
          Statuts de demande (+ une valeur inconnue)
        </p>

        <div className="flex flex-wrap items-center gap-3">
          {["ouverte", "satisfaite", "expiree", "annulee", "en_test"].map((status) => (
            <StatusChip key={status} status={status} />
          ))}
        </div>
      </Card>

      {/* Test du composant UrgencyBadge */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">UrgencyBadge</h2>

        <div className="flex flex-wrap items-center gap-3">
          {["24h", "48h", "72h"].map((urgency) => (
            <UrgencyBadge key={urgency} urgency={urgency} />
          ))}
        </div>

        <p className="text-sm text-ink-500">
          Aperçu d'une carte de besoin (assemblage des composants)
        </p>

        <Card
          as="article"
          className="flex max-w-sm items-start justify-between"
        >
          <div className="space-y-3">
            <BloodGroupPill group="O+" size="lg" />
            <p className="text-xl font-bold">5 poches recherchées</p>
          </div>
          <UrgencyBadge urgency="24h" />
        </Card>
      </Card>

      {/* Test du composant NeedCard */}
      <Card as="section" className="space-y-4">
        <h2 className="text-xl font-bold">NeedCard</h2>

        <p className="text-sm text-ink-500">
          Avec bouton (page d'accueil, espace donneur)
        </p>

        <div className="grid gap-4 md:grid-cols-3">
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

        <p className="text-sm text-ink-500">
          Sans bouton (pas de onReserve)
        </p>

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

    </main>
  );
}

