import { Pencil } from "lucide-react";
import { formatDayTime } from "../../lib/format";
import BloodGroupPill from "../ui/BloodGroupPill";
import Button from "../ui/Button";
import Card from "../ui/Card";
import StatusChip from "../ui/StatusChip";

/**
 * Carte d'un stock en version mobile (maquette 6).
 * Affiche une ligne de GET /stocks telle quelle ; le statut (level) vient de Laravel.
 * - stock : { id, blood_group, quantity, threshold, level, updated_at }
 * - onEdit(stock) : ouvre la fenêtre de modification (étape 5.5)
 * La cascade d'apparition est faite par la page avec Stagger / StaggerItem (étape 5.7).
 */
export default function StockCard({ stock, onEdit }) {
  const critical = stock.level === "critique";

  return (
    <Card
      as="article"
      aria-label={`Stock ${stock.blood_group.replace("-", "−")}`}
      // Bordure rosée pour un stock critique ; « ! » : prioritaire sur la bordure par défaut de Card
      className={critical ? "border-blood-600/25!" : ""}
    >
      <div className="flex items-center justify-between gap-3">
        <BloodGroupPill group={stock.blood_group} />
        <StatusChip status={stock.level} />
      </div>

      <p className="mt-4 flex items-baseline gap-2">
        <span className={`text-3xl font-bold ${critical ? "text-blood-600" : "text-ink-900"}`}>
          {stock.quantity}
        </span>
        <span className="text-ink-500">
          {stock.quantity > 1 ? "poches" : "poche"} · seuil {stock.threshold}
        </span>
      </p>

      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-sm text-ink-500">Mis à jour le {formatDayTime(stock.updated_at)}</p>
        <Button variant="ghost" size="sm" onClick={() => onEdit(stock)}>
          <Pencil aria-hidden="true" className="size-4" />
          Modifier
        </Button>
      </div>
    </Card>
  );
}